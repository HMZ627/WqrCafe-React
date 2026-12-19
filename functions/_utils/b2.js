async function sha1Hex(input) {
  const bytes =
    input instanceof ArrayBuffer
      ? new Uint8Array(input)
      : input instanceof Uint8Array
      ? input
      : new TextEncoder().encode(String(input));
  const hashBuffer = await crypto.subtle.digest('SHA-1', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function authorizeB2(env) {
  const keyId = String(env.B2_KEY_ID || '').trim();
  const appKey = String(env.B2_APPLICATION_KEY || '').trim();
  const bucketName = String(env.B2_BUCKET_NAME || '').trim();

  if (!keyId || !appKey || !bucketName) {
    return null;
  }

  const basic = btoa(`${keyId}:${appKey}`);
  const resp = await fetch('https://api.backblazeb2.com/b2api/v2/b2_authorize_account', {
    method: 'GET',
    headers: { Authorization: `Basic ${basic}` },
    signal: AbortSignal.timeout(8000),
  });

  if (!resp.ok) return null;
  const auth = await resp.json();

  const apiUrl = auth.apiUrl || auth.apiInfo?.storageApi?.apiUrl;
  const downloadUrl = auth.downloadUrl || auth.apiInfo?.storageApi?.downloadUrl;
  const authToken = auth.authorizationToken;
  let bucketId = auth.allowed?.bucketId || auth.apiInfo?.storageApi?.bucketId || '';

  // If using an all-buckets key, look up bucketId by bucketName
  if (!bucketId && apiUrl) {
    const listResp = await fetch(`${apiUrl}/b2api/v2/b2_list_buckets`, {
      method: 'POST',
      headers: {
        Authorization: authToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ accountId: auth.accountId, bucketName }),
      signal: AbortSignal.timeout(8000),
    });
    if (listResp.ok) {
      const listData = await listResp.json();
      const found = (listData.buckets || []).find((b) => b.bucketName === bucketName);
      if (found) bucketId = found.bucketId;
    }
  }

  if (!apiUrl || !authToken || !bucketId) return null;
  return { apiUrl, downloadUrl, authToken, bucketId, bucketName };
}

export async function uploadToBackblazeB2(env, fileBuffer, objectKey, contentType) {
  const auth = await authorizeB2(env);
  if (!auth) return false;

  const urlResp = await fetch(`${auth.apiUrl}/b2api/v2/b2_get_upload_url`, {
    method: 'POST',
    headers: {
      Authorization: auth.authToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ bucketId: auth.bucketId }),
    signal: AbortSignal.timeout(8000),
  });

  if (!urlResp.ok) return false;
  const uploadInfo = await urlResp.json();
  if (!uploadInfo.uploadUrl || !uploadInfo.authorizationToken) return false;

  const sha1 = await sha1Hex(fileBuffer);
  const encodedKey = objectKey.split('/').map(encodeURIComponent).join('/');

  const putResp = await fetch(uploadInfo.uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: uploadInfo.authorizationToken,
      'X-Bz-File-Name': encodedKey,
      'Content-Type': contentType || 'b2/x-auto',
      'X-Bz-Content-Sha1': sha1,
    },
    body: fileBuffer,
    signal: AbortSignal.timeout(12000),
  });

  return putResp.ok;
}

export async function fetchFromBackblazeB2(env, objectKey) {
  const auth = await authorizeB2(env);
  if (!auth || !auth.downloadUrl) return null;

  const encodedKey = objectKey.split('/').map(encodeURIComponent).join('/');
  const fileUrl = `${auth.downloadUrl}/file/${encodeURIComponent(auth.bucketName)}/${encodedKey}`;

  const resp = await fetch(fileUrl, {
    method: 'GET',
    headers: { Authorization: auth.authToken },
    signal: AbortSignal.timeout(10000),
  });

  if (!resp.ok) return null;
  return resp;
}
