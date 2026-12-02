import { SetMetadata } from '@nestjs/common';
import { PerfilUsuario } from '../generated/prisma/enums';

export const PERFIS_KEY = 'perfis';
/** Restringe a rota a perfis específicos. Ex.: @Perfis('ADMIN') */
export const Perfis = (...perfis: PerfilUsuario[]) => SetMetadata(PERFIS_KEY, perfis);
