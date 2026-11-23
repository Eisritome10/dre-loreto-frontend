import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { Area, TipoDocumento, UsuarioOpcion } from './types';

const larga = { staleTime: 5 * 60_000 };

export const useAreas = () => useQuery({ queryKey: ['areas'], queryFn: () => api<Area[]>('/areas'), ...larga });
export const useTipos = () => useQuery({ queryKey: ['tipos'], queryFn: () => api<TipoDocumento[]>('/document-types'), ...larga });
export const useUsuariosOpciones = () => useQuery({ queryKey: ['usuarios-opciones'], queryFn: () => api<UsuarioOpcion[]>('/users/options'), ...larga });
