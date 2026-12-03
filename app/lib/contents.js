export const PROJECT_NAME = 'Marimultimidia';

/**
 * Retorna o resumo de conteúdos publicados no servidor sem roundtrip HTTP.
 */
export async function getContentsSummary() {
  return {
    total: 0,
    project: PROJECT_NAME,
  };
}
