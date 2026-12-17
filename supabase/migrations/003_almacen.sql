-- Almacén privado para cédulas, licencias y certificados (máximo 3 MB por archivo)
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('documentos','documentos',false,3145728,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;

-- la usan las reglas de abajo: dueño del archivo, o ayudante autorizado por el dueño
create function public.puede_ver_documento(p_ruta text) returns boolean language sql stable security definer set search_path='' as
$$ select split_part(p_ruta,'/',1)=auth.uid()::text
     or exists(select 1 from minga.ayudas where ayudante=auth.uid() and persona::text=split_part(p_ruta,'/',1)) $$;
revoke all on function public.puede_ver_documento(text) from public, anon;
grant execute on function public.puede_ver_documento(text) to authenticated;

create policy "ver documentos propios o de quien ayudo" on storage.objects for select to authenticated
  using (bucket_id='documentos' and public.puede_ver_documento(name));
create policy "subir a mi carpeta" on storage.objects for insert to authenticated
  with check (bucket_id='documentos' and (storage.foldername(name))[1]=auth.uid()::text
    and (select count(*) from storage.objects o where o.bucket_id='documentos' and (storage.foldername(o.name))[1]=auth.uid()::text) < 12);
create policy "borrar de mi carpeta" on storage.objects for delete to authenticated
  using (bucket_id='documentos' and (storage.foldername(name))[1]=auth.uid()::text);
