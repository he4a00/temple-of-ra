export async function GET() {
  return Response.json({
    ok: true,
    game: 'temple-of-ra',
    runtime: 'nextjs-app-router',
    timestamp: new Date().toISOString(),
  });
}
