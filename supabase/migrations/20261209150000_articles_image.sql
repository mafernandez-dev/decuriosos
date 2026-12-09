alter table public.articles
  add column if not exists image text;

comment on column public.articles.image is 'Ruta opcional de portada 16:9 (ej. articles/mi-portada.png). Si es NULL, se usa /articles/<slug>.png.';