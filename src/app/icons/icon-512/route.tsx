import { ImageResponse } from "next/og";

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #09090b 0%, #18181b 100%)",
        }}
      >
        <div
          style={{
            width: 360,
            height: 360,
            borderRadius: 88,
            background: "linear-gradient(135deg, #34d399 0%, #06b6d4 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#09090b",
            fontSize: 172,
            fontWeight: 900,
            letterSpacing: -8,
          }}
        >
          IP
        </div>
      </div>
    ),
    { width: 512, height: 512 }
  );
}
