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
          borderRadius: 40,
        }}
      >
        <div
          style={{
            width: 140,
            height: 140,
            borderRadius: 34,
            background: "linear-gradient(135deg, #34d399 0%, #06b6d4 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#09090b",
            fontSize: 64,
            fontWeight: 900,
            letterSpacing: -3,
          }}
        >
          IP
        </div>
      </div>
    ),
    { width: 192, height: 192 }
  );
}
