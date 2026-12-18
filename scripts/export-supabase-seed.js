// Legacy utility kept as a guard so old instructions fail with a clear message.
// Article content is managed in Supabase; there is no local articles.js source.
process.stderr.write(
  'Este exportador ya no está disponible: administra los artículos desde el panel de DeCuriosos, que los guarda en Supabase.\n'
);
process.exitCode = 1;
