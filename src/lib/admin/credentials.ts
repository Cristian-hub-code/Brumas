async function timingSafeEqual(a: string, b: string): Promise<boolean> {
	const encoder = new TextEncoder();
	const [hashA, hashB] = await Promise.all([
		crypto.subtle.digest("SHA-256", encoder.encode(a)),
		crypto.subtle.digest("SHA-256", encoder.encode(b)),
	]);

	const bytesA = new Uint8Array(hashA);
	const bytesB = new Uint8Array(hashB);
	let mismatch = 0;
	for (let i = 0; i < bytesA.length; i += 1) {
		mismatch |= bytesA[i] ^ bytesB[i];
	}

	return mismatch === 0;
}

export async function verifyCredentials(
	username: string,
	password: string,
	expectedUsername: string,
	expectedPassword: string,
): Promise<boolean> {
	const [usernameMatches, passwordMatches] = await Promise.all([
		timingSafeEqual(username, expectedUsername),
		timingSafeEqual(password, expectedPassword),
	]);

	return usernameMatches && passwordMatches;
}
