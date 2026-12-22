-- Agrega la tonalidad de color del perfil (independiente de la plantilla).
-- Valores esperados: 'azul' | 'indigo' | 'esmeralda'. NULL = compat (se resuelve en app).
alter table public.curriculums
  add column if not exists tono text;
