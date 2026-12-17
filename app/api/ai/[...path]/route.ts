import { NextRequest, NextResponse } from "next/server";

const AI_API_INTERNAL_URL =
  process.env.AI_API_INTERNAL_URL || "http://ai-api:5000";

async function proxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const targetPath = path.join("/");
  const targetUrl = `${AI_API_INTERNAL_URL.replace(/\/$/, "")}/${targetPath}`;

  try {
    const contentType = req.headers.get("content-type") || "";
    const headers: Record<string, string> = {};
    let body: BodyInit | undefined;

    if (req.method !== "GET" && req.method !== "HEAD") {
      if (contentType.includes("multipart/form-data")) {
        const incomingForm = await req.formData();
        const outgoingForm = new FormData();
        incomingForm.forEach((value, key) => {
          outgoingForm.append(key, value);
        });
        body = outgoingForm;
      } else {
        if (contentType) {
          headers["Content-Type"] = contentType;
        }
        body = await req.text();
      }
    }

    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body,
      cache: "no-store",
    });

    const upstreamContentType =
      upstream.headers.get("content-type") || "application/json";
    const responseBody = await upstream.text();

    return new NextResponse(responseBody, {
      status: upstream.status,
      headers: {
        "Content-Type": upstreamContentType,
      },
    });
  } catch (error) {
    console.error(`AI API proxy error (${targetUrl}):`, error);
    return NextResponse.json(
      {
        error:
          "AI API service is unreachable. Make sure the ai-api container is running.",
      },
      { status: 503 }
    );
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(req, context);
}
