// Portal da Logística · gestão de usuários (só para master ativo)
// Ações: listar, criar, editar, ativo, senha, excluir.
// O login vira um e-mail interno (<login>@DOMINIO); nenhum e-mail é enviado.
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const DOMINIO = "portal.riosfarma.com.br";
const MODULOS = ["nfd", "cli", "ag", "rh", "emb1", "emb2", "emb3", "pul", "col", "dev"];
const LOGIN_RE = /^[a-z0-9._-]{3,40}$/;
const BANIDO = "876000h"; // ~100 anos: usuário desativado não consegue renovar a sessão

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const resp = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const erro = (mensagem: string, status = 400) => resp({ erro: mensagem }, status);

function chaveSecreta(): string {
  try {
    const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default;
    if (k) return k;
  } catch (_) { /* usa a chave legada */ }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
}
const admin = createClient(Deno.env.get("SUPABASE_URL")!, chaveSecreta(), {
  auth: { persistSession: false, autoRefreshToken: false },
});

type Perfil = { user_id: string; nome: string; login: string; perfil: string; modulos: string[]; ativo: boolean; criado_em: string };

const limparNome = (v: unknown) => String(v ?? "").trim().slice(0, 80);
const limparModulos = (perfil: string, v: unknown) =>
  perfil === "master" ? [...MODULOS] : [...new Set((Array.isArray(v) ? v : []).map(String))].filter((m) => MODULOS.includes(m));
const senhaValida = (s: unknown) => typeof s === "string" && s.length >= 8 && s.length <= 72;

async function mastersAtivos(excetoId?: string): Promise<number> {
  let q = admin.from("perfis").select("user_id", { count: "exact", head: true }).eq("perfil", "master").eq("ativo", true);
  if (excetoId) q = q.neq("user_id", excetoId);
  const { count, error } = await q;
  if (error) throw error;
  return count ?? 0;
}

async function buscar(id: string): Promise<Perfil | null> {
  const { data, error } = await admin.from("perfis").select("*").eq("user_id", id).maybeSingle();
  if (error) throw error;
  return data as Perfil | null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return erro("Método não permitido.", 405);

  // Quem está chamando: valida o token no servidor de autenticação e exige master ativo
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return erro("Sessão ausente.", 401);
  let acao = "";
  try {
    const { data: quem, error: eUser } = await admin.auth.getUser(token);
    if (eUser || !quem?.user) return erro("Sessão inválida ou expirada.", 401);
    const eu = await buscar(quem.user.id);
    if (!eu || !eu.ativo || eu.perfil !== "master") return erro("Apenas usuários master podem gerenciar usuários.", 403);

    let corpo: Record<string, unknown>;
    try { corpo = await req.json(); } catch (_) { return erro("Requisição inválida."); }
    acao = String(corpo.acao ?? "");
    const id = String(corpo.id ?? "");

    if (acao === "listar") {
      const { data, error } = await admin.from("perfis").select("*").order("nome");
      if (error) throw error;
      return resp({ usuarios: data });
    }

    if (acao === "criar") {
      const nome = limparNome(corpo.nome);
      const login = String(corpo.login ?? "").trim().toLowerCase();
      const perfil = corpo.perfil === "master" ? "master" : "operador";
      const modulos = limparModulos(perfil, corpo.modulos);
      if (!nome) return erro("Informe o nome.");
      if (!LOGIN_RE.test(login)) return erro("Usuário: 3 a 40 caracteres, só letras minúsculas, números, ponto, hífen ou sublinhado.");
      if (!senhaValida(corpo.senha)) return erro("A senha precisa ter de 8 a 72 caracteres.");
      if (!modulos.length) return erro("Marque pelo menos um módulo para este usuário.");
      const { data: existe } = await admin.from("perfis").select("user_id").eq("login", login).maybeSingle();
      if (existe) return erro(`Já existe um usuário "${login}".`);

      const { data: novo, error: eCria } = await admin.auth.admin.createUser({
        email: `${login}@${DOMINIO}`,
        password: corpo.senha as string,
        email_confirm: true,
        app_metadata: { login },
      });
      if (eCria || !novo?.user) {
        const msg = /already|registered|exists/i.test(eCria?.message ?? "") ? `Já existe um usuário "${login}".` : "Não foi possível criar o usuário.";
        return erro(msg);
      }
      const { error: ePerfil } = await admin.from("perfis").insert({ user_id: novo.user.id, nome, login, perfil, modulos });
      if (ePerfil) {
        await admin.auth.admin.deleteUser(novo.user.id);
        throw ePerfil;
      }
      return resp({ ok: true, id: novo.user.id });
    }

    const alvo = id ? await buscar(id) : null;
    if (!alvo) return erro("Usuário não encontrado.", 404);
    const souEu = alvo.user_id === eu.user_id;

    if (acao === "editar") {
      const nome = limparNome(corpo.nome);
      const perfil = corpo.perfil === "master" ? "master" : "operador";
      const modulos = limparModulos(perfil, corpo.modulos);
      if (!nome) return erro("Informe o nome.");
      if (!modulos.length) return erro("Marque pelo menos um módulo para este usuário.");
      if (souEu && perfil !== "master") return erro("Você não pode retirar o seu próprio acesso master.");
      if (alvo.perfil === "master" && alvo.ativo && perfil !== "master" && (await mastersAtivos(alvo.user_id)) === 0)
        return erro("É preciso manter pelo menos um usuário master ativo.");
      const { error } = await admin.from("perfis").update({ nome, perfil, modulos }).eq("user_id", alvo.user_id);
      if (error) throw error;
      return resp({ ok: true });
    }

    if (acao === "ativo") {
      const ativo = corpo.ativo === true;
      if (souEu) return erro("Você não pode desativar o seu próprio usuário.");
      if (!ativo && alvo.perfil === "master" && (await mastersAtivos(alvo.user_id)) === 0)
        return erro("É preciso manter pelo menos um usuário master ativo.");
      const { error: eBan } = await admin.auth.admin.updateUserById(alvo.user_id, { ban_duration: ativo ? "none" : BANIDO });
      if (eBan) throw eBan;
      const { error } = await admin.from("perfis").update({ ativo }).eq("user_id", alvo.user_id);
      if (error) throw error;
      return resp({ ok: true });
    }

    if (acao === "senha") {
      if (!senhaValida(corpo.senha)) return erro("A senha precisa ter de 8 a 72 caracteres.");
      const { error } = await admin.auth.admin.updateUserById(alvo.user_id, { password: corpo.senha as string });
      if (error) throw error;
      return resp({ ok: true });
    }

    if (acao === "excluir") {
      if (souEu) return erro("Você não pode excluir o seu próprio usuário.");
      if (alvo.perfil === "master" && alvo.ativo && (await mastersAtivos(alvo.user_id)) === 0)
        return erro("É preciso manter pelo menos um usuário master ativo.");
      const { error } = await admin.auth.admin.deleteUser(alvo.user_id); // o perfil sai junto (on delete cascade)
      if (error) throw error;
      return resp({ ok: true });
    }

    return erro("Ação desconhecida.");
  } catch (e) {
    console.error("usuarios:", acao, e);
    return erro("Erro no servidor. Tente de novo em instantes.", 500);
  }
});
