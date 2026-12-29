// Edge Function para criação segura de contas de professores por administradores.
// A chave SUPABASE_SERVICE_ROLE_KEY existe apenas neste ambiente de servidor.
//
// Deploy:
//   supabase functions deploy create-teacher-account

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface CreateTeacherPayload {
  name?: string;
  email?: string;
  password?: string;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Método não permitido.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'Configuração do servidor Supabase incompleta.' }, 500);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Autenticação necessária.' }, 401);
  }

  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userError } = await callerClient.auth.getUser();
  if (userError || !userData.user) {
    return jsonResponse({ error: 'Sessão inválida ou expirada.' }, 401);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  const { data: callerProfile, error: profileError } = await adminClient
    .from('profiles')
    .select('role, active')
    .eq('id', userData.user.id)
    .single();

  if (profileError || !callerProfile || callerProfile.role !== 'admin' || !callerProfile.active) {
    return jsonResponse(
      { error: 'Somente administradores podem cadastrar contas de professores.' },
      403,
    );
  }

  let payload: CreateTeacherPayload;
  try {
    payload = (await req.json()) as CreateTeacherPayload;
  } catch {
    return jsonResponse({ error: 'Corpo da requisição inválido.' }, 400);
  }

  const name = payload.name?.trim() ?? '';
  const email = payload.email?.trim().toLowerCase() ?? '';
  const password = payload.password ?? '';

  if (name.length < 2) {
    return jsonResponse({ error: 'Informe o nome completo do professor.' }, 400);
  }
  if (!email.includes('@')) {
    return jsonResponse({ error: 'Informe um e-mail válido.' }, 400);
  }
  if (password.length < 8) {
    return jsonResponse({ error: 'A senha inicial deve ter pelo menos 8 caracteres.' }, 400);
  }

  const { data: createdAuth, error: createAuthError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });

  if (createAuthError || !createdAuth.user) {
    return jsonResponse(
      { error: createAuthError?.message ?? 'Não foi possível criar a conta do professor.' },
      400,
    );
  }

  const userId = createdAuth.user.id;

  const { error: insertProfileError } = await adminClient.from('profiles').insert({
    id: userId,
    full_name: name,
    email,
    role: 'teacher',
    active: true,
  });

  if (insertProfileError) {
    await adminClient.auth.admin.deleteUser(userId);
    return jsonResponse({ error: 'Erro ao criar perfil do professor.' }, 500);
  }

  const { data: teacher, error: insertTeacherError } = await adminClient
    .from('teachers')
    .insert({
      profile_id: userId,
      name,
      email,
      active: true,
    })
    .select('id, profile_id, name, email, active, created_at, updated_at')
    .single();

  if (insertTeacherError) {
    await adminClient.auth.admin.deleteUser(userId);
    return jsonResponse({ error: 'Erro ao registrar professor no banco.' }, 500);
  }

  return jsonResponse({ teacher }, 201);
});
