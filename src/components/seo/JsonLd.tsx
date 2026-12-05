export function JsonLd({ data }: { data: unknown }) {
  const serialized = JSON.stringify(data);
  if (!serialized) return null;

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: serialized.replace(/</g, "\\u003c"),
      }}
    />
  );
}
