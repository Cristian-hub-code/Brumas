export function jsonResponse(body: unknown, status: number): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			"Cache-Control": "no-store",
			"Content-Type": "application/json; charset=utf-8",
		},
	});
}

export function redirectTo(location: string): Response {
	return new Response(null, { status: 303, headers: { Location: location } });
}

// Content-Length is attacker-controlled and optional (e.g. chunked transfer
// encoding omits it), so it can only reject obviously-oversized requests
// early. The real limit is enforced after the body is actually read, the
// same two-step pattern used for JSON bodies in api/orders.ts.
export async function readLimitedFormData(
	request: Request,
	maxBytes: number,
): Promise<FormData | "too_large"> {
	const contentLength = request.headers.get("content-length");
	if (contentLength && Number(contentLength) > maxBytes) {
		return "too_large";
	}

	const rawBody = await request.arrayBuffer();
	if (rawBody.byteLength > maxBytes) {
		return "too_large";
	}

	return new Response(rawBody, {
		headers: { "content-type": request.headers.get("content-type") ?? "" },
	}).formData();
}
