const EMPTY_SHA256 =
  'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

async function sha256Hex(input) {
  const bytes =
    typeof input === 'string'
      ? new TextEncoder().encode(input)
      : input instanceof ArrayBuffer
      ? new Uint8Array(input)
      : input;
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hmacSha256(key, message) {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    typeof key === 'string' ? enc.encode(key) : key,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, enc.encode(message)));
}

async function signB2Request({ method, endpoint, bucket, objectKey, payloadHash, keyId, appKey }) {
  const cleanEndpoint = endpoint.replace(/\/+$/, '');
  const urlObj = new URL(cleanEndpoint);
  const host = urlObj.host;
  const region = host.split('.')[1] || 'us-west-004';

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);

  const canonicalUri = `/${bucket}/${objectKey}`;
  const canonicalHeaders = `host:${host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    method,
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const algorithm = 'AWS4-HMAC-SHA256';
  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = [
    algorithm,
    amzDate,
    credentialScope,
    await sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = await hmacSha256(`AWS4${appKey}`, dateStamp);
  const kRegion = await hmacSha256(kDate, region);
  const kService = await hmacSha256(kRegion, 's3');
  const kSigning = await hmacSha256(kService, 'aws4_request');
  const sigBytes = await hmacSha256(kSigning, stringToSign);
  const signature = Array.from(sigBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return {
    targetUrl: `${cleanEndpoint}${canonicalUri}`,
    headers: {
      Authorization: `${algorithm} Credential=${keyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
      'X-Amz-Date': amzDate,
      'X-Amz-Content-Sha256': payloadHash,
    },
  };
}

export async function uploadToBackblazeB2(env, fileBuffer, objectKey, contentType) {
  if (!env.B2_KEY_ID || !env.B2_APPLICATION_KEY || !env.B2_BUCKET_NAME || !env.B2_ENDPOINT_URL) {
    return false;
  }

  const payloadHash = await sha256Hex(fileBuffer);
  const signed = await signB2Request({
    method: 'PUT',
    endpoint: env.B2_ENDPOINT_URL,
    bucket: env.B2_BUCKET_NAME,
    objectKey,
    payloadHash,
    keyId: env.B2_KEY_ID,
    appKey: env.B2_APPLICATION_KEY,
  });

  const resp = await fetch(signed.targetUrl, {
    method: 'PUT',
    headers: {
      ...signed.headers,
      'Content-Type': contentType,
    },
    body: fileBuffer,
    signal: AbortSignal.timeout(12000),
  });

  return resp.ok;
}

export async function fetchFromBackblazeB2(env, objectKey) {
  if (!env.B2_KEY_ID || !env.B2_APPLICATION_KEY || !env.B2_BUCKET_NAME || !env.B2_ENDPOINT_URL) {
    return null;
  }

  const signed = await signB2Request({
    method: 'GET',
    endpoint: env.B2_ENDPOINT_URL,
    bucket: env.B2_BUCKET_NAME,
    objectKey,
    payloadHash: EMPTY_SHA256,
    keyId: env.B2_KEY_ID,
    appKey: env.B2_APPLICATION_KEY,
  });

  const resp = await fetch(signed.targetUrl, {
    method: 'GET',
    headers: signed.headers,
    signal: AbortSignal.timeout(10000),
  });

  if (!resp.ok) return null;
  return resp;
}
