const PUBLIC_KEY_JWK: JsonWebKey = {
  key_ops: ['encrypt'],
  ext: true,
  alg: 'RSA-OAEP-256',
  kty: 'RSA',
  n: 'vVbgtiOAMl3wkDPyitGbajuL6nNhZxaflfsGdTvrEqHCSZXkNyZGawNV7i6F-KmRe-dNcq_N3eeB0i0H8iiSHrStnepLTih3RkZdlWFTqPLMB2aDEWgBopxWelDDtitWKX7GjUCMDvVofCkAhNdSg9r_hfulTBzW4JFHz6hmXtEVkynlWucavukPgGVse0oAEiftKrFrKQaWXKeBmhGIpRczmP_RT7Mf2Eht-lMVSWntGtK9pTB37aY7RTMhM-VXGt7MhULwc3ARlfO4M2jUtFuyLxxvh-HADgAFcSL5374ObO_mIudt4AGaD0ilSAjEGmEKFC_riX_q4Wnb09NBWQ',
  e: 'AQAB',
};

const SALT_B64 = 'PcW4A8jo1T1kZ/8oRGfq1w==';
const IV_B64 = 'm3KLdeoZ5ghFUwG+';
const WRAPPED_PRIV_B64 =
  'bJK4EheXi6YYZtuM1eLF9pbVnzie3/UNhs51libGKaPjoGv2yhH/H1j+wADKRT/80UWML1eRqi3UaqZQzLqTYr9Q7mptl76OkAZKGQ08im6c3BGS6e1cQLpNFf9kYtRwS4GSJp/WfLZzLsY3EqOTDl32YJipnCQYzcvVubk1kpZJQqjzGJ2vCCIQRZVYCSoyVyCUOjVA7rpq+CTSgjNrNk5zrTTZsQqoQxqsY1Pyciey+YhTN9qm3MmSDepYaQrOx5YqsdttDUHgojH0KhIYiy0ueSYdx+qzBTIly4rfKBrlzRcuYV3eztdO2jjRCuJG/6fUmATtpz8iDkrK+LhwQJ5hrg80rpScD++nvIPkSTjr8LrEd8d+J6ekBUuk1VBOxGoiugsgc2mutG01/0OOWffR7XhjRLrIfoNbXbS0fng3K19Zi0dvQ1Dl4P1XFbjvz01sWk4EzxHWnGatOFIa7fruVK1MNPMZtqvq2zjSkHIVGhzyJ6C902lH0d6Ek2tTbM+7SytW3kl0AW4Y2yMakayoOxZpcNnGwBNND19WFFwOqqQsVtsMqy2POZi2NPOu7bYcdcQo4KanL6M9rgjuzPOdCtIkXSStoFugvE0gO+yOzVLpBMbgA9kWAN1QBLHy4gGbaNQglXx2i1kai+57K7wDqsrScg6+0fL2p5pnm9Ltj8e6MvU2lYO6mFfgB+8f6fb0kcXspJlD/TlDE+NgrSotUcemVkeUOoSeCcBsbc5UzINGv6gLGR/mzIhpw+9e1Yzk7/681vOR9awQPmWiLOI85Q/G8LeJgo8Fw9XSzgf4YuFSE/ItrL0yb5z6TqbMxBcDxFcpYYXsQ9GUImoP9YaSUrnNr9VYUxBqc+WMvhlL+E0v7sVR60FHjzgDTbMjNrh8WN+mgfe4pnEmTMTjVCSiMCZLSUsFlTFCTo+R0prX6gyZcwGLrYWrzthtTBo/XZFH8gJurXiGRl/ItDPYMMXSsgi0mmZi6Htud0A2KLXj1CmOmPP2Q3wZxqvqyE9BO6L/kG08RUcfPZS1to8HmM9ANt49PyNbdcPsjbj5Flst211FjISXn/ylqb662HAhQVHNUzGmpjj876NJHHGk/VZ3kU8YK7+/Ml6oA6ddYgnrTAVlomXEk9zN9qkg0PZn3nPI9V+i1FqrLON1YdJ3cXWAYvM/E7pLDg06ILyl/JU5ZMgUZbDHHo80sSogAzj0bdXbv3M9PTaNA9jfSFUYdt1FUm/JyPTlqfGFmEn+nk1gwyKyijFpaRzpYpfhcWHmINiinClfLmsvPzV1D48gZznWEhqLe/LQwl395u0C5oH5NZy0eIB5CfgsMfC5A//LgOB3X+BB0dU6TpvJWxI+l6BKmISQM7TanY2pOxNqr/+fkSGnLlVvBnsKQqArbUo/24k9gbUfrqwRNsJNOcjWUxH0iP6IUvBo0JQvkW1svYLjSiSL261q6hBG+IGtKjKZ4Mw740Z5sMu4+lXUfaX6MdmundB4ZcWlECgtyYPMhKDjv6dwkvKRXkp8v9j5Y+3Fm9SbNpr6rzE7rzENJehgimt3fAKZVI4S+H8X2YS8VOxBhRVPsX931NeyKgKmw9C8ZoPg9rFzkdNQZsG1fBBU10eYkyH0hDMLSDlDeuFZml3r';

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

let cachedPublicKey: CryptoKey | null = null;

async function getPublicKey(): Promise<CryptoKey> {
  if (cachedPublicKey) return cachedPublicKey;
  cachedPublicKey = await crypto.subtle.importKey(
    'jwk',
    PUBLIC_KEY_JWK,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['encrypt']
  );
  return cachedPublicKey;
}

export async function encryptStudentInfo(plainText: string): Promise<string> {
  const key = await getPublicKey();
  const encoded = new TextEncoder().encode(plainText.trim());
  const encrypted = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, key, encoded);
  return bytesToBase64(new Uint8Array(encrypted));
}

export async function unlockTeacherPrivateKey(passcode: string): Promise<CryptoKey | null> {
  try {
    const salt = base64ToBytes(SALT_B64);
    const iv = base64ToBytes(IV_B64);
    const wrapped = base64ToBytes(WRAPPED_PRIV_B64);

    const baseKey = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(passcode.trim()),
      'PBKDF2',
      false,
      ['deriveKey']
    );

    const aesKey = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt as BufferSource,
        iterations: 100000,
        hash: 'SHA-256',
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );

    const pkcs8Buffer = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      aesKey,
      wrapped as BufferSource
    );

    return await crypto.subtle.importKey(
      'pkcs8',
      pkcs8Buffer,
      { name: 'RSA-OAEP', hash: 'SHA-256' },
      false,
      ['decrypt']
    );
  } catch {
    return null;
  }
}

export async function decryptStudentInfo(
  privateKey: CryptoKey,
  encryptedB64: string
): Promise<string> {
  try {
    const cipherBytes = base64ToBytes(encryptedB64);
    const decryptedBuffer = await crypto.subtle.decrypt(
      { name: 'RSA-OAEP' },
      privateKey,
      cipherBytes as BufferSource
    );
    return new TextDecoder().decode(decryptedBuffer);
  } catch {
    return '(복호화 실패)';
  }
}
