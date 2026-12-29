interface ErrorWithCode {
  code?: string;
  message?: string;
}

export function getFriendlyErrorMessage(error: unknown, fallback = 'Ocorreu um erro inesperado.'): string {
  if (!error) return fallback;

  if (typeof error === 'string') {
    return error;
  }

  const err = error as ErrorWithCode;
  const code = err.code ?? '';
  const message = err.message ?? '';

  if (code === '23505') {
    return 'Já existe um registro com esses dados.';
  }
  if (code === '23503') {
    return 'Não é possível concluir a operação porque existem registros vinculados.';
  }
  if (code === '23514') {
    return 'Os dados informados violam uma regra de validação.';
  }
  if (code === '42501') {
    return 'Você não tem permissão para realizar esta ação.';
  }

  if (message.includes('Invalid login credentials')) {
    return 'E-mail ou senha inválidos.';
  }
  if (message.includes('Failed to fetch')) {
    return 'Não foi possível conectar ao servidor. Verifique sua conexão.';
  }

  return message || fallback;
}
