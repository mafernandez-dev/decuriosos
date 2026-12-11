-- Los datos adoptan las categorías compartidas
update public.datos set cat = 'animales' where cat = 'criaturas';
update public.datos set cat = 'espacio'  where cat = 'planeta';

-- Limpieza segura: solo borra si quedaron huérfanas (sin artículos ni datos)
delete from public.categories
 where slug in ('criaturas','planeta')
   and not exists (select 1 from public.articles a where a.category = public.categories.slug)
   and not exists (select 1 from public.datos d where d.cat = public.categories.slug);