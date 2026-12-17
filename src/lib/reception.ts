/**
 * Conta restrita da Recepção / Computador da Barbearia (Unidade Matriz).
 * Acesso limitado exclusivamente a funções operacionais:
 * - Visualizar agenda dos profissionais
 * - Confirmar, concluir, remarcar e cancelar agendamentos
 * - Lançar atendimentos de balcão (Walk-in)
 * - Consultar lista básica de clientes VIP (sem saldo/faturamento)
 *
 * Bloqueado estritamente de financeiro, fechamento de caixa, despesas, gorjetas,
 * carteira/saldo, comissões e ajustes privados do gestor.
 */

export const RECEPTION_ACCOUNT = {
  id: "recepcao-matriz",
  name: "Recepção Barbearia",
  email: "pedro_apcf@hotmail.com",
  phone: "5565992378251",
  role: "RECEPTION" as const,
  aliases: ["recepcao", "recepção", "balcao", "balcão", "recepcao-matriz", "pedro_apcf"],
  // Hash bcrypt da senha inicial "Recepcao#PF2026"
  passwordHash: "$2b$10$/W2xYyC8R.2VsNRslaTiN.0PkW2oloPdVia8AvuS99AL57oGqP2Q2",
};

export const RECEPTION_RESTRICTED_ROUTES = [
  "/dashboard/financeiro",
  "/dashboard/fechamento",
  "/dashboard/settings",
] as const;

export function isReceptionIdentity(id?: string | null, email?: string | null): boolean {
  const cleanId = (id || "").trim().toLowerCase();
  const cleanEmail = (email || "").trim().toLowerCase();
  return (
    cleanId === RECEPTION_ACCOUNT.id ||
    cleanEmail === RECEPTION_ACCOUNT.email.toLowerCase()
  );
}
