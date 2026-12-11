-- Las categorías de Datos pasan a la tabla compartida categories
insert into public.categories (slug, label_es, label_en, color) values
  ('criaturas', 'Criaturas', 'Creatures', '#059669'),
  ('cuerpo', 'Cuerpo humano', 'Human body', '#DB2777'),
  ('planeta', 'Espacio y Tierra', 'Space & Earth', '#0284C7')
on conflict (slug) do nothing;