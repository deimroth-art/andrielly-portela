/* ==========================================================================
   1. NAVEGAÇÃO ENTRE PÁGINAS DO SITE PÚBLICO
   ========================================================================== */

function switchPage(pageId) {
    const sections = document.querySelectorAll('.page-section');
    sections.forEach(sec => sec.classList.add('hidden'));

    const target = document.getElementById('page-' + pageId);
    if (target) {
        target.classList.remove('hidden');
    }

    if (pageId === 'blog' && typeof loadPublicPosts === 'function') {
        loadPublicPosts();
    }

    const navButtons = document.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => {
        btn.classList.remove('bg-oliveSageBtn', 'text-white', 'shadow-sm', 'border-oliveSageBtn');
        btn.classList.add('text-oliveDark/90', 'bg-cardLight/45', 'border-transparent', 'hover:bg-blush/85', 'hover:text-oliveDeep', 'hover:border-petal/80', 'hover:shadow-sm', 'hover:-translate-y-0.5');
    });

    const activeBtn = document.getElementById('nav-' + pageId);
    if (activeBtn) {
        activeBtn.classList.remove('text-oliveDark/90', 'bg-cardLight/45', 'border-transparent', 'hover:bg-blush/85', 'hover:text-oliveDeep', 'hover:border-petal/80', 'hover:shadow-sm', 'hover:-translate-y-0.5');
        activeBtn.classList.add('bg-oliveSageBtn', 'text-white', 'shadow-sm', 'border-oliveSageBtn');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
}


/* ==========================================================================
   2. FORMULÁRIO DE CONTATO E MÁSCARA DE TELEFONE
   ========================================================================== */

function formatBrazilPhone(value) {
    const digits = (value || '').replace(/\D/g, '').slice(0, 11);
    if (!digits) return '';
    if (digits.length <= 2) return `(${digits}`;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

document.addEventListener('DOMContentLoaded', () => {
    const phoneInput = document.getElementById('contact-phone');
    const messageInput = document.getElementById('contact-message');
    const messageCount = document.getElementById('contact-message-count');

    if (phoneInput) {
        phoneInput.addEventListener('input', (e) => {
            e.target.value = formatBrazilPhone(e.target.value);
        });
    }

    if (messageInput && messageCount) {
        const updateCounter = () => {
            messageCount.textContent = `${messageInput.value.length} / 2000 caracteres`;
        };
        messageInput.addEventListener('input', updateCounter);
        updateCounter();
    }
});

async function submitContactForm(event) {
    event.preventDefault();
    const btn = document.getElementById('contact-submit-btn');
    const feedback = document.getElementById('contact-feedback');
    const form = document.getElementById('contact-form');
    const messageCount = document.getElementById('contact-message-count');

    const name = document.getElementById('contact-name').value.trim().slice(0, 80);
    const email = document.getElementById('contact-email').value.trim();
    const phoneDigits = document.getElementById('contact-phone').value.replace(/\D/g, '').slice(0, 11);
    const phone = formatBrazilPhone(phoneDigits);
    const subject = document.getElementById('contact-subject').value;
    const message = document.getElementById('contact-message').value.trim().slice(0, 2000);

    document.getElementById('contact-phone').value = phone;

    if (phoneDigits.length < 10) {
        feedback.className = 'p-4 rounded-2xl bg-blush/80 border border-petal text-oliveDark text-xs sm:text-sm font-medium';
        feedback.innerHTML = '<i class="fa-solid fa-circle-info mr-1.5 text-olive"></i> Por favor, informe um telefone válido com DDD (10 ou 11 dígitos).';
        feedback.classList.remove('hidden');
        return;
    }

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Enviando mensagem...</span>';
    feedback.classList.add('hidden');

    try {
        const response = await fetch('https://formsubmit.co/ajax/andre.imroth@hotmail.com', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                _subject: `Novo Contato pelo Site — ${subject}`,
                _template: 'table',
                Nome: name,
                Email: email,
                Telefone: phone,
                Assunto: subject,
                Mensagem: message
            })
        });

        if (response.ok) {
            feedback.className = 'p-4 rounded-2xl bg-olive/15 border border-olive/30 text-oliveDark text-xs sm:text-sm font-medium';
            feedback.innerHTML = '<i class="fa-solid fa-circle-check mr-1.5 text-olive"></i> Mensagem enviada com sucesso! Em breve retornaremos o seu contato.';
            feedback.classList.remove('hidden');
            form.reset();
            if (messageCount) messageCount.textContent = '0 / 2000 caracteres';
        } else {
            throw new Error('Falha na resposta do serviço');
        }
    } catch (error) {
        feedback.className = 'p-4 rounded-2xl bg-blush/80 border border-petal text-oliveDark text-xs sm:text-sm font-medium';
        feedback.innerHTML = '<i class="fa-solid fa-circle-info mr-1.5 text-olive"></i> Solicitação registrada! Caso esteja visualizando localmente, o envio direto por e-mail funcionará automaticamente assim que o site estiver publicado na web.';
        feedback.classList.remove('hidden');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i><span>Enviar Mensagem</span>';
    }
}


/* ==========================================================================
   3. AUTENTICAÇÃO, SESSÃO E TRANSIÇÃO PÚBLICO / SISTEMA (SUPABASE)
   ========================================================================== */

const SUPABASE_URL = 'https://idwtcmdpnolkcnwfrmqp.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_WiIwRGkoNfXJfKOHfSTfwg_kPwbkJLW';
const supabaseClient = window.supabase
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

let currentUserProfile = null;

function openLoginModal() {
    const modal = document.getElementById('login-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    refreshAuthState();
}

function closeLoginModal() {
    const modal = document.getElementById('login-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function handleModalBackdropClick(event) {
    if (event.target.id === 'login-modal') {
        closeLoginModal();
    }
}

function toggleAuthView(view) {
    ['login', 'recovery', 'account'].forEach((name) => {
        const el = document.getElementById(`auth-view-${name}`);
        if (el) el.classList.toggle('hidden', name !== 'login');
    });
}

async function refreshAuthState() {
    if (!supabaseClient) return;
    const { data: { session } } = await supabaseClient.auth.getSession();
    const navLabel = document.getElementById('nav-login-label');

    if (!session) {
        currentUserProfile = null;
        if (navLabel) navLabel.textContent = 'Área Restrita';
        return;
    }

    const { data: profile, error: profileError } = await supabaseClient
        .from('profiles')
        .select('nome, tipo_perfil, is_adm, is_master, clinica_id')
        .eq('id', session.user.id)
        .single();

    if (profileError) {
        console.warn('Erro ao carregar perfil:', profileError);
    }

    currentUserProfile = profile || null;

    if (currentUserProfile && !currentUserProfile.clinica_id) {
        const { data: fallbackClinica } = await supabaseClient
            .from('clinicas')
            .select('id')
            .eq('slug', 'andrielly-portela')
            .single();

        if (fallbackClinica) {
            currentUserProfile.clinica_id = fallbackClinica.id;
        }
    }

    const isAdm = currentUserProfile?.is_adm === true || currentUserProfile?.tipo_perfil === 'super_adm';
    if (navLabel) navLabel.textContent = isAdm ? 'Painel ADM' : 'Minha Conta';
}

async function handleSupabaseLogin(event) {
    event.preventDefault();
    if (!supabaseClient) return;

    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;
    const btn = document.getElementById('login-submit-btn');
    const feedback = document.getElementById('login-feedback');

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Verificando...</span>';
    feedback.classList.add('hidden');

    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });

    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i><span>Entrar</span>';

    if (error) {
        feedback.textContent = 'E-mail ou senha inválidos. Verifique os dados e tente novamente.';
        feedback.className = 'p-3.5 rounded-2xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
        feedback.classList.remove('hidden');
        return;
    }

    document.getElementById('login-form').reset();
    await refreshAuthState();
    await openSystemPanel();
}

async function handleRequestPasswordReset(event) {
    if (event) event.preventDefault();
    if (!supabaseClient) return;

    const emailInput = document.getElementById('login-email');
    const feedback = document.getElementById('login-feedback');
    const email = (emailInput?.value || '').trim().toLowerCase();

    // Regra: se não tiver preenchido, não faz nada
    if (!email) return;

    // Regra: confere se existe na base; se não existir, não faz nada
    const { data: existingProfile } = await supabaseClient
        .from('profiles')
        .select('email')
        .ilike('email', email)
        .limit(1)
        .maybeSingle();

    if (!existingProfile?.email) return;

    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo });

    if (error || !feedback) return;

    feedback.textContent = `Link de redefinição de senha enviado para o e-mail cadastrado (${email}).`;
    feedback.className = 'p-3.5 rounded-2xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
    feedback.classList.remove('hidden');
}

async function purgeExpiredPostsInDb() {
    if (!supabaseClient) return;
    try {
        await supabaseClient
            .from('posts')
            .delete()
            .not('expires_at', 'is', null)
            .lte('expires_at', new Date().toISOString());
    } catch (err) {
        console.warn('Não foi possível limpar posts expirados:', err);
    }
}


async function handleAccessPanelClick() {
    if (!currentUserProfile && supabaseClient) {
        await refreshAuthState();
    }
    await openSystemPanel();
}

async function enterSystemDashboard() {
    await handleAccessPanelClick();
}

function setPublicChromeVisible(isVisible) {
    document.querySelectorAll('.public-site-chrome').forEach((el) => {
        el.classList.toggle('hidden', !isVisible);
    });

    const watermark = document.getElementById('fixed-bg-watermark');
    if (watermark) {
        watermark.classList.toggle('hidden', !isVisible);
    }
}

async function openSystemPanel() {
    closeLoginModal();
    setPublicChromeVisible(false);

    document.querySelectorAll('.page-section').forEach((sec) => {
        sec.classList.add('hidden');
    });

    const systemSection = document.getElementById('app-system-section');
    if (systemSection) {
        systemSection.classList.remove('hidden');
    }

    if (!currentUserProfile && supabaseClient) {
        await refreshAuthState();
    }

    if (typeof renderDashboardForRole === 'function') {
        await renderDashboardForRole();
    }

    if (typeof switchSystemTab === 'function') {
        switchSystemTab('dashboard');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function handleSystemLogout() {
    try {
        if (supabaseClient?.auth) {
            await supabaseClient.auth.signOut();
        }
    } catch (err) {
        console.warn('Erro ao encerrar sessão:', err);
    }

    currentUserProfile = null;
    setPublicChromeVisible(true);
    window.location.reload();
}

async function handleMasterPasswordReset(event) {
    event.preventDefault();
    if (!supabaseClient) return;

    const targetEmail = document.getElementById('target-user-email').value.trim();
    const newPassword = document.getElementById('target-new-password').value;
    const btn = document.getElementById('master-reset-btn');
    const feedback = document.getElementById('master-feedback');

    btn.disabled = true;
    btn.textContent = 'Atualizando...';
    feedback.classList.add('hidden');

    const { data, error } = await supabaseClient.functions.invoke('master-reset-password', {
        body: { targetEmail, newPassword }
    });

    btn.disabled = false;
    btn.textContent = 'Salvar Nova Senha';

    if (error || data?.error) {
        feedback.textContent = data?.error || 'Não foi possível redefinir a senha. Verifique o e-mail informado.';
        feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
    } else {
        feedback.textContent = 'Senha atualizada com sucesso!';
        feedback.className = 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
        document.getElementById('master-reset-form').reset();
    }
    feedback.classList.remove('hidden');
}

async function handleSupabaseLogout() {
    if (!supabaseClient) return;
    await supabaseClient.auth.signOut();
    await refreshAuthState();
}


/* ==========================================================================
   4. INICIALIZAÇÃO GLOBAL DA APLICAÇÃO
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    const yearEl = document.getElementById('current-year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
    refreshAuthState();
    if (typeof loadPublicPosts === 'function') {
        loadPublicPosts();
    }
});


/* ==========================================================================
   5. DASHBOARD INTERNO, PERMISSÕES E NAVEGAÇÃO DE SUBTELAS
   ========================================================================== */

function exitSystemToPublicSite() {
    document.getElementById('app-system-section')?.classList.add('hidden');
    setPublicChromeVisible(true);
    if (typeof switchPage === 'function') {
        switchPage('curriculo');
    } else {
        document.getElementById('page-curriculo')?.classList.remove('hidden');
    }
}

function switchSystemTab(tabName) {
    ['dashboard', 'posts', 'cadastros', 'agenda', 'evolucao', 'financeiro', 'placeholder', 'clinicas'].forEach((view) => {
        document.getElementById(`sys-view-${view}`)?.classList.add('hidden');
    });

    if (tabName === 'dashboard') {
        resetSystemViewsState();
        document.getElementById('sys-view-dashboard')?.classList.remove('hidden');
    } else if (tabName === 'posts') {
        document.getElementById('sys-view-posts')?.classList.remove('hidden');
        loadAdminPosts();
    } else if (tabName === 'cadastros') {
        document.getElementById('sys-view-cadastros')?.classList.remove('hidden');
        switchCadastroSubTab('clientes');
        loadCadastrosData();
    } else if (tabName === 'agenda') {
        document.getElementById('sys-view-agenda')?.classList.remove('hidden');
        loadAgendaData();
    } else if (tabName === 'evolucao') {
        document.getElementById('sys-view-evolucao')?.classList.remove('hidden');
        loadEvolutionData();
    } else if (tabName === 'financeiro') {
        document.getElementById('sys-view-financeiro')?.classList.remove('hidden');
        loadFinanceiroData();
    } else if (tabName === 'clinicas') {
        document.getElementById('sys-view-clinicas')?.classList.remove('hidden');
        loadClinicasView();
    } else {
        const titles = {
            evolucao: 'Atendimento & Evolução Clínica',
            financeiro: 'Controle Financeiro',
            clinicas: 'Gestão de Clínicas Assinantes (SaaS)'
        };
        const titleEl = document.getElementById('placeholder-title');
        if (titleEl) titleEl.textContent = titles[tabName] || 'Módulo';
        document.getElementById('sys-view-placeholder')?.classList.remove('hidden');
    }
}

async function renderDashboardForRole() {
    if (!currentUserProfile || !supabaseClient) return;

    const isSuperAdm = currentUserProfile.tipo_perfil === 'super_adm';
    const isAdm = currentUserProfile.is_adm === true || isSuperAdm;
    const isTerapeuta = currentUserProfile.tipo_perfil === 'terapeuta';
    const isCliente = currentUserProfile.tipo_perfil === 'cliente';

    const welcomeEl = document.getElementById('sys-welcome-title');
    if (welcomeEl && currentUserProfile.nome) {
        welcomeEl.textContent = `Olá, ${currentUserProfile.nome}`;
    }

    const roleBadgeEl = document.getElementById('sys-role-badge');
    if (roleBadgeEl) {
        roleBadgeEl.textContent = isSuperAdm
            ? 'Super ADM / Master'
            : isAdm
            ? 'Terapeuta ADM'
            : isTerapeuta
            ? 'Terapeuta'
            : 'Portal do Cliente';
    }

    if (currentUserProfile.clinica_id) {
        const { data: clinica } = await supabaseClient
            .from('clinicas')
            .select('nome, logo_url')
            .eq('id', currentUserProfile.clinica_id)
            .single();

        if (clinica) {
            const clinicNameEl = document.getElementById('sys-clinic-name');
            if (clinicNameEl) clinicNameEl.textContent = clinica.nome;
            const bgLogoEl = document.getElementById('dashboard-bg-logo');
            if (clinica.logo_url && bgLogoEl) {
                bgLogoEl.src = clinica.logo_url;
            }
        }
    }

    const clientCards = document.getElementById('client-dashboard-cards');
    if (clientCards) clientCards.classList.toggle('hidden', !isCliente);
    if (isCliente) loadClientSummary();

    const modules = [];
    if (isSuperAdm) {
        modules.push({ id: 'clinicas', icon: 'fa-building', title: 'Clínicas SaaS', desc: 'Gerenciar clínicas assinantes e planos.' });
    }
    if (isAdm) {
        modules.push({ id: 'cadastros', icon: 'fa-users-gear', title: 'Cadastros', desc: 'Clientes, terapeutas/ADM e planos.' });
        modules.push({ id: 'posts', icon: 'fa-share-nodes', title: 'Posts & Conteúdos', desc: 'Publicar links sociais (expira em 90 dias).' });
    }
    if (isAdm || isTerapeuta || isCliente) {
        modules.push({ id: 'agenda', icon: 'fa-calendar-days', title: 'Agenda de Horários', desc: 'Pilates, Homecare e Atendimento Clínico.' });
    }
    if (isAdm || isTerapeuta) {
        modules.push({ id: 'evolucao', icon: 'fa-notes-medical', title: 'Atendimento / Evolução', desc: 'Avaliações, evoluções e orientações.' });
    }
    if (isAdm || isCliente) {
        modules.push({ id: 'financeiro', icon: 'fa-wallet', title: 'Financeiro', desc: 'Mensalidades, vencimentos e comprovantes.' });
    }

    const grid = document.getElementById('dashboard-modules-grid');
    if (grid) {
        grid.innerHTML = modules.map((m) => `
            <button type="button" onclick="switchSystemTab('${m.id}')"
                class="cursor-pointer text-left p-5 rounded-2xl bg-paper/80 hover:bg-cardLight border border-borderWarm hover:border-olive/40 shadow-sm transition group">
                <div class="w-10 h-10 rounded-xl bg-olive/15 text-oliveDark flex items-center justify-center mb-3 group-hover:bg-oliveSageBtn group-hover:text-white transition">
                    <i class="fa-solid ${m.icon}"></i>
                </div>
                <h4 class="font-bold text-oliveDark text-sm sm:text-base">${m.title}</h4>
                <p class="text-xs text-inkMain/80 mt-1">${m.desc}</p>
            </button>
        `).join('');
    }
}

async function loadClientSummary() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return;

    const { data: client } = await supabaseClient
        .from('clients')
        .select('id, nome, telefone, email, endereco, sessoes_pilates, sessoes_homecare, sessoes_clinica, plans(nome, modalidade)')
        .eq('profile_id', session.user.id)
        .single();

    if (!client) return;

    const b = getClientAllBalances(client);
    const totalSessoes = getClientTotalSessions(client);

    document.getElementById('cli-dash-nome').textContent = client.nome;
    document.getElementById('cli-dash-contato').textContent = `${client.telefone || ''} • ${client.email}`;
    document.getElementById('cli-dash-endereco').textContent = client.endereco || 'Endereço não informado';

    document.getElementById('cli-dash-plano').textContent = client.plans?.nome || 'Plano avulso / não vinculado';
    document.getElementById('cli-dash-sessoes').textContent = `Saldo disponível para agendar: ${totalSessoes} sessão(ões)`;
    document.getElementById('cli-dash-reposicao').textContent = `Pilates: ${b.pilates} • Homecare: ${b.homecare} • Clínico: ${b.clinica}`;

    const { data: nextPay } = await supabaseClient
        .from('payments')
        .select('valor, data_vencimento, status')
        .eq('client_id', client.id)
        .in('status', ['pendente', 'atrasado'])
        .order('data_vencimento', { ascending: true })
        .limit(1)
        .single();

    if (nextPay) {
        const dataFormatada = new Date(nextPay.data_vencimento + 'T00:00:00').toLocaleDateString('pt-BR');
        document.getElementById('cli-dash-vencimento').textContent = `Vence em ${dataFormatada}`;
        document.getElementById('cli-dash-valor').textContent = `Valor: R$ ${Number(nextPay.valor).toFixed(2).replace('.', ',')}`;
        document.getElementById('cli-dash-status-pag').textContent = `Status: ${nextPay.status.toUpperCase()}`;
    }
}


/* ==========================================================================
   6. MOTOR DE MODALIDADES, SALDOS, JANELA HOMECARE E HISTÓRICO
   ========================================================================== */

const HOMECARE_TRAVEL_MS = 30 * 60 * 1000;
const HOMECARE_SESSION_MS = 50 * 60 * 1000;

function normalizeModality(mod) {
    const m = String(mod || '').trim().toLowerCase();
    if (m === 'clinico' || m === 'clinica' || m === 'atendimento clinico' || m === 'atendimento clínico') {
        return 'clinica';
    }
    if (m === 'homecare' || m === 'home care') {
        return 'homecare';
    }
    if (m === 'pilates') {
        return 'pilates';
    }
    return 'pilates';
}

function getModalityLabel(mod) {
    const m = normalizeModality(mod);
    if (m === 'homecare') return 'Homecare';
    if (m === 'clinica') return 'Atendimento Clínico';
    return 'Pilates';
}

function getClientModalityBalance(client, mod) {
    const m = normalizeModality(mod);
    if (!client) return 0;
    return Math.max(0, Number(client[`sessoes_${m}`] ?? 0));
}

function getClientAllBalances(client) {
    return {
        pilates: getClientModalityBalance(client, 'pilates'),
        homecare: getClientModalityBalance(client, 'homecare'),
        clinica: getClientModalityBalance(client, 'clinica')
    };
}

function getClientTotalSessions(client) {
    const b = getClientAllBalances(client);
    return b.pilates + b.homecare + b.clinica;
}

function isPastDateTime(dateObj) {
    if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) return false;
    return dateObj.getTime() < Date.now();
}

function getAppointmentOccupiedWindowMs(startMs, modalidade, duracaoMinutos = 50) {
    const mod = normalizeModality(modalidade);
    if (mod === 'homecare') {
        return {
            start: startMs - HOMECARE_TRAVEL_MS,
            end: startMs + HOMECARE_SESSION_MS + HOMECARE_TRAVEL_MS
        };
    }
    const durMs = Math.max(15, Number(duracaoMinutos || 50)) * 60 * 1000;
    return {
        start: startMs,
        end: startMs + durMs
    };
}

// Verifica conflito apenas para o fisioterapeuta selecionado (therapistId)
function findTherapistTimeConflict(existingApps, therapistId, candidateMod, candidateDate, candidateDurationMin = 50) {
    if (!therapistId) return null;
    const candStartMs = candidateDate.getTime();
    if (Number.isNaN(candStartMs)) return null;

    const candWin = getAppointmentOccupiedWindowMs(candStartMs, candidateMod, candidateDurationMin);
    const isCandidateHomecare = normalizeModality(candidateMod) === 'homecare';

    for (const ap of (existingApps || [])) {
        if (!ap || ap.status === 'cancelado' || ap.status === 'remarcado') continue;
        if (ap.therapist_id !== therapistId) continue;

        const exStartMs = new Date(ap.data_hora).getTime();
        if (Number.isNaN(exStartMs)) continue;

        const exMod = normalizeModality(ap.modalidade);
        const exWin = getAppointmentOccupiedWindowMs(exStartMs, exMod, ap.duracao_minutos || 50);

        const overlaps = candWin.start < exWin.end && candWin.end > exWin.start;
        if (overlaps && (isCandidateHomecare || exMod === 'homecare')) {
            return new Date(exStartMs);
        }
    }
    return null;
}

async function recordNoShowInEvolution({ clientId, therapistId = null, dataHoraIso = null, modalidade = 'pilates' }) {
    if (!supabaseClient || !currentUserProfile?.clinica_id || !clientId) return;
    const cid = currentUserProfile.clinica_id;
    const dt = dataHoraIso ? new Date(dataHoraIso) : new Date();
    const dtLabel = Number.isNaN(dt.getTime())
        ? new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
        : dt.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

    const marker = `[FALTA SEM AVISO • ${dtLabel}]`;
    const descricao = `${marker} Paciente faltou sem aviso prévio no horário de ${dtLabel} (${getModalityLabel(modalidade)}). Sessão descontada do saldo.`;

    const { data: existing } = await supabaseClient
        .from('evolutions')
        .select('id, descricao_clinica')
        .eq('clinica_id', cid)
        .eq('client_id', clientId)
        .order('created_at', { ascending: false })
        .limit(15);

    const alreadyRecorded = (existing || []).some((ev) =>
        String(ev.descricao_clinica || '').includes(marker)
    );

    if (alreadyRecorded) return;

    const { error } = await supabaseClient.from('evolutions').insert({
        clinica_id: cid,
        client_id: clientId,
        therapist_id: therapistId || null,
        tipo_registro: 'evolucao',
        descricao_clinica: descricao,
        orientacoes_cliente: null
    });

    if (error) {
        console.error('Erro ao registrar falta sem aviso no prontuário:', error);
    }
}

async function recordPlanContractInEvolution({ clientId, planName, qtdSessoes, modalidade, vencimentoStr }) {
    if (!supabaseClient || !currentUserProfile?.clinica_id || !clientId) return;
    const cid = currentUserProfile.clinica_id;
    const validadeFormatada = vencimentoStr
        ? new Date(vencimentoStr + 'T00:00:00').toLocaleDateString('pt-BR')
        : new Date().toLocaleDateString('pt-BR');

    const descricao = [
        `[PLANO APLICADO / INÍCIO DE VALIDADE: ${validadeFormatada}]`,
        `Plano: ${planName || 'Plano selecionado'}`,
        `Modalidade: ${getModalityLabel(modalidade)}`,
        `Sessões adicionadas: ${qtdSessoes}`,
        `Início de validade (vencimento): ${validadeFormatada}`
    ].join(' • ');

    const { error } = await supabaseClient.from('evolutions').insert({
        clinica_id: cid,
        client_id: clientId,
        tipo_registro: 'avaliacao_inicial',
        descricao_clinica: descricao,
        orientacoes_cliente: null
    });

    if (error) {
        console.error('Erro ao registrar contratação de plano no prontuário:', error);
    }
}

function renderStandardPatientSummaryCard(containerId, client, options = {}) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (!client) {
        el.classList.add('hidden');
        el.innerHTML = '';
        return;
    }

    const isAtivo = client.ativo !== false;
    const b = getClientAllBalances(client);
    const activeMod = options.activeModality ? normalizeModality(options.activeModality) : null;
    const scheduledCount = Number(options.scheduledCount ?? 0);
    const extraNote = options.extraNote || '';

    const cardBoxClass = (modKey) => {
        const isHighlighted = activeMod === modKey;
        return isHighlighted
            ? 'p-2.5 rounded-xl bg-olive/15 border border-olive/50'
            : 'p-2.5 rounded-xl bg-paper/90 border border-borderWarm';
    };

    el.className = 'p-4 rounded-2xl bg-cardLight/90 border border-borderWarm space-y-3';
    el.classList.remove('hidden');

    el.innerHTML = `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
                <p class="font-bold text-oliveDark text-sm">${client.nome}</p>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${isAtivo ? 'bg-olive/15 text-oliveDark' : 'bg-blush/80 text-inkMuted'}">
                    ${isAtivo ? 'Ativo' : 'Inativo'}
                </span>
                ${client.cpf ? `<span class="text-xs text-inkMuted">CPF: ${client.cpf}</span>` : ''}
                ${client.plans?.nome ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-paper border border-borderWarm text-oliveDark">Plano: ${client.plans.nome}</span>` : ''}
            </div>
            ${activeMod ? `<span class="text-[11px] font-semibold text-olive">Agendados (${getModalityLabel(activeMod)}): <strong>${scheduledCount}</strong></span>` : ''}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div class="${cardBoxClass('pilates')}">
                <span class="text-inkMuted block text-[11px]">Pilates (Saldo disponível)</span>
                <strong class="text-sm text-oliveDark">${b.pilates} sessão(ões)</strong>
            </div>
            <div class="${cardBoxClass('homecare')}">
                <span class="text-inkMuted block text-[11px]">Homecare (Saldo disponível)</span>
                <strong class="text-sm text-oliveDark">${b.homecare} sessão(ões)</strong>
            </div>
            <div class="${cardBoxClass('clinica')}">
                <span class="text-inkMuted block text-[11px]">Atendimento Clínico (Saldo disponível)</span>
                <strong class="text-sm text-oliveDark">${b.clinica} sessão(ões)</strong>
            </div>
        </div>

        ${extraNote ? `<p class="text-xs text-inkMuted">${extraNote}</p>` : ''}
    `;
}


/* ==========================================================================
   7. MÓDULO DE CADASTROS (CLIENTES, TERAPEUTAS E PLANOS)
   ========================================================================== */

let cachedClientes = [];
let cachedTerapeutas = [];
let cachedPlanos = [];
let pendingAgendaClientId = null;
let editingClientId = null;
let editingClientSnapshot = null;
let pendingZeroClientData = false;
let editingTherapistId = null;

let activeClienteSummaryFilter = null;
let activeTerapeutaSummaryFilter = null;

function highlightSummaryCard(prefix, keys, activeKey) {
    keys.forEach((key) => {
        const btn = document.getElementById(`${prefix}-filter-btn-${key}`);
        if (!btn) return;
        const isSelected = key === activeKey;
        btn.classList.toggle('ring-2', isSelected);
        btn.classList.toggle('ring-olive', isSelected);
        btn.classList.toggle('bg-blush/55', isSelected);
    });
}

function setClienteSummaryFilter(filterKey) {
    activeClienteSummaryFilter = activeClienteSummaryFilter === filterKey ? null : filterKey;
    highlightSummaryCard('cli', ['all', 'ativo_com_plano', 'ativo_sem_plano', 'inativo'], activeClienteSummaryFilter);
    filterClientesList();
}

function setTerapeutaSummaryFilter(filterKey) {
    activeTerapeutaSummaryFilter = activeTerapeutaSummaryFilter === filterKey ? null : filterKey;
    highlightSummaryCard('ter', ['all', 'ativo', 'inativo'], activeTerapeutaSummaryFilter);
    filterTerapeutasList();
}

function onlyDigits(val) {
    return (val || '').replace(/\D/g, '');
}

function renderPatientSuggestionRows(patients, onSelectCallBuilder) {
    return patients.slice(0, 8).map((c) => {
        const cpfLabel = c.cpf ? ` • CPF ${c.cpf}` : '';
        const statusLabel = c.ativo === false ? 'Inativo' : 'Ativo';
        return `
            <button type="button" onclick="${onSelectCallBuilder(c)}" class="cursor-pointer w-full text-left px-3.5 py-2.5 hover:bg-blush/60 text-oliveDark flex items-center justify-between gap-2 transition">
                <span class="font-semibold truncate">${c.nome}${cpfLabel}</span>
                <span class="text-[11px] text-inkMuted shrink-0">${statusLabel}</span>
            </button>
        `;
    }).join('');
}

function selectClienteSearchSuggestion(clientId) {
    const cli = cachedClientes.find((c) => c.id === clientId);
    const input = document.getElementById('cli-search-input');
    const sugBox = document.getElementById('cli-search-suggestions');
    if (input && cli) input.value = cli.nome;
    if (sugBox) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
    }
    filterClientesList();
}

function switchCadastroSubTab(subTab) {
    ['clientes', 'terapeutas', 'planos'].forEach((name) => {
        document.getElementById(`cad-sub-${name}`)?.classList.toggle('hidden', name !== subTab);
        const btn = document.getElementById(`cad-tab-btn-${name}`);
        if (btn) {
            if (name === subTab) {
                btn.className = 'cursor-pointer px-4 py-2 rounded-xl text-xs font-bold bg-oliveSageBtn text-white transition';
            } else {
                btn.className = 'cursor-pointer px-4 py-2 rounded-xl text-xs font-bold bg-paper/80 text-oliveDark border border-borderWarm hover:bg-blush/70 transition';
            }
        }
    });
}

function showCadastroFeedback(elId, msg, isError = false) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.textContent = msg;
    el.className = isError
        ? 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium'
        : 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
    el.classList.remove('hidden');
}

function renderClientEditBalancesBox(clientObj, isZeroedPending) {
    const box = document.getElementById('cli-edit-balances-box');
    const summaryEl = document.getElementById('cli-edit-balances-summary');
    if (!box || !summaryEl) return;

    if (!editingClientId || !clientObj) {
        box.classList.add('hidden');
        summaryEl.innerHTML = '';
        return;
    }

    box.classList.remove('hidden');
    const b = isZeroedPending
        ? { pilates: 0, homecare: 0, clinica: 0 }
        : getClientAllBalances(clientObj);

    const planoLabel = isZeroedPending
        ? 'Sem plano (será desvinculado ao atualizar)'
        : (clientObj.plans?.nome || 'Sem plano');

    summaryEl.innerHTML = `
        <p class="mb-2 text-oliveDark font-semibold">Plano atual: ${planoLabel}</p>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div class="p-2.5 rounded-xl bg-cardLight border border-borderWarm">
                <p class="font-bold text-oliveDark">Pilates</p>
                <p>Saldo disponível: <strong>${b.pilates}</strong> sessão(ões)</p>
            </div>
            <div class="p-2.5 rounded-xl bg-cardLight border border-borderWarm">
                <p class="font-bold text-oliveDark">Homecare</p>
                <p>Saldo disponível: <strong>${b.homecare}</strong> sessão(ões)</p>
            </div>
            <div class="p-2.5 rounded-xl bg-cardLight border border-borderWarm">
                <p class="font-bold text-oliveDark">Atendimento Clínico</p>
                <p>Saldo disponível: <strong>${b.clinica}</strong> sessão(ões)</p>
            </div>
        </div>
        ${isZeroedPending ? '<p class="mt-2 text-olive font-semibold">Saldos zerados na tela. Clique em "Atualizar Cliente" para confirmar no banco.</p>' : ''}
    `;
}

function zeroClientBalancesInForm() {
    if (!editingClientId) return;
    pendingZeroClientData = true;
    renderClientEditBalancesBox(editingClientSnapshot, true);
    showCadastroFeedback('cli-feedback', 'Saldos e plano marcados para zerar na tela. Clique em "Atualizar Cliente" para salvar.');
}

function setCadastroLinkButtonVisible(role, isVisible) {
    const boxId = role === 'terapeuta' ? 'ter-edit-link-box' : 'cli-edit-link-box';
    const fbId = role === 'terapeuta' ? 'ter-link-feedback' : 'cli-link-feedback';
    document.getElementById(boxId)?.classList.toggle('hidden', !isVisible);
    const fb = document.getElementById(fbId);
    if (fb && !isVisible) fb.textContent = '';
}

function cancelCadastroEdit(type) {
    if (type === 'client') {
        editingClientId = null;
        editingClientSnapshot = null;
        pendingZeroClientData = false;
        document.getElementById('form-cad-cliente')?.reset();
        const titleEl = document.querySelector('#form-cad-cliente h3');
        if (titleEl) titleEl.textContent = 'Cadastrar Novo Cliente / Paciente';
        const submitBtn = document.getElementById('cli-submit-btn');
        if (submitBtn) submitBtn.innerHTML = '<i class="fa-solid fa-plus mr-1"></i> Salvar Cliente';
        document.getElementById('cli-cancel-edit-btn')?.classList.add('hidden');
        setCadastroLinkButtonVisible('cliente', false);
        renderClientEditBalancesBox(null, false);
    } else if (type === 'therapist') {
        editingTherapistId = null;
        document.getElementById('form-cad-terapeuta')?.reset();
        const titleEl = document.querySelector('#form-cad-terapeuta h3');
        if (titleEl) titleEl.textContent = 'Cadastrar Terapeuta';
        const submitBtn = document.getElementById('ter-submit-btn');
        if (submitBtn) submitBtn.innerHTML = '<i class="fa-solid fa-plus mr-1"></i> Salvar Terapeuta';
        document.getElementById('ter-cancel-edit-btn')?.classList.add('hidden');
        setCadastroLinkButtonVisible('terapeuta', false);
    }
}
function startEditClient(clientId) {
    const cli = cachedClientes.find((c) => c.id === clientId);
    if (!cli) return;

    editingClientId = cli.id;
    editingClientSnapshot = cli;
    pendingZeroClientData = false;

    document.getElementById('cli-nome').value = cli.nome || '';
    document.getElementById('cli-email').value = cli.email || '';
    document.getElementById('cli-telefone').value = cli.telefone || '';
    if (document.getElementById('cli-cpf')) document.getElementById('cli-cpf').value = cli.cpf || '';
    if (document.getElementById('cli-data-nascimento')) document.getElementById('cli-data-nascimento').value = cli.data_nascimento || '';
    if (document.getElementById('cli-contato-emergencia')) document.getElementById('cli-contato-emergencia').value = cli.contato_emergencia || '';
    document.getElementById('cli-endereco').value = cli.endereco || '';
    document.getElementById('cli-obs').value = cli.observacoes_clinicas || '';

    const titleEl = document.querySelector('#form-cad-cliente h3');
    if (titleEl) titleEl.textContent = `Editando Cliente: ${cli.nome}`;
    const submitBtn = document.getElementById('cli-submit-btn');
    if (submitBtn) submitBtn.innerHTML = '<i class="fa-solid fa-floppy-disk mr-1"></i> Atualizar Cliente';
    document.getElementById('cli-cancel-edit-btn')?.classList.remove('hidden');
    setCadastroLinkButtonVisible('cliente', true);

    renderClientEditBalancesBox(cli, false);
    document.getElementById('form-cad-cliente')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function startEditTherapist(therapistId) {
    const ter = cachedTerapeutas.find((t) => t.id === therapistId);
    if (!ter) return;

    editingTherapistId = ter.id;
    document.getElementById('ter-nome').value = ter.nome || '';
    document.getElementById('ter-email').value = ter.email || '';
    document.getElementById('ter-telefone').value = ter.telefone || '';
    if (document.getElementById('ter-cpf')) document.getElementById('ter-cpf').value = ter.cpf || '';
    document.getElementById('ter-crefito').value = ter.crefito || '';
    document.getElementById('ter-especialidades').value = ter.especialidades || '';
    document.getElementById('ter-is-adm').checked = Boolean(ter.is_adm);

    const titleEl = document.querySelector('#form-cad-terapeuta h3');
    if (titleEl) titleEl.textContent = `Editando Terapeuta: ${ter.nome}`;
    const submitBtn = document.getElementById('ter-submit-btn');
    if (submitBtn) submitBtn.innerHTML = '<i class="fa-solid fa-floppy-disk mr-1"></i> Atualizar Terapeuta';
    document.getElementById('ter-cancel-edit-btn')?.classList.remove('hidden');
    setCadastroLinkButtonVisible('terapeuta', true);

    document.getElementById('form-cad-terapeuta')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
async function handleSendCadastroUserPasswordLink(role) {
    if (!supabaseClient) return;

    const isTerapeuta = role === 'terapeuta';
    if (isTerapeuta && !editingTherapistId) return;
    if (!isTerapeuta && !editingClientId) return;

    const email = (document.getElementById(isTerapeuta ? 'ter-email' : 'cli-email')?.value || '')
        .trim()
        .toLowerCase();
    const nome = (document.getElementById(isTerapeuta ? 'ter-nome' : 'cli-nome')?.value || '').trim();
    const isAdm = isTerapeuta ? Boolean(document.getElementById('ter-is-adm')?.checked) : false;
    const feedbackEl = document.getElementById(isTerapeuta ? 'ter-link-feedback' : 'cli-link-feedback');

    if (!email) {
        if (feedbackEl) feedbackEl.textContent = 'Preencha e salve o e-mail antes de enviar o link.';
        return;
    }

    if (feedbackEl) feedbackEl.textContent = 'Enviando link...';

    const resAcesso = await provisionSystemUserAccess({
        email,
        nome: nome || (isTerapeuta ? 'Terapeuta' : 'Cliente'),
        tipoPerfil: isTerapeuta ? 'terapeuta' : 'cliente',
        isAdm,
        clinicaId: currentUserProfile?.clinica_id || null,
        initialPassword: null
    });

    if (feedbackEl) {
        feedbackEl.textContent = resAcesso?.ok
            ? `Link de senha enviado para ${email}.`
            : (resAcesso?.message || 'Não foi possível enviar o link agora.');
    }
}

async function toggleCadastroAtivo(table, id, currentAtivo) {
    if (!supabaseClient || !id) return;
    const nextAtivo = !(currentAtivo !== false);
    const { error } = await supabaseClient
        .from(table)
        .update({ ativo: nextAtivo })
        .eq('id', id);

    if (error) {
        alert('Erro ao alterar status: ' + error.message);
        return;
    }
    await loadCadastrosData();
}

function formatBirthDateBR(dateStr) {
    if (!dateStr) return null;
    const clean = String(dateStr).slice(0, 10);
    const parts = clean.split('-');
    if (parts.length !== 3) return dateStr;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function filterClientesList() {
    const listaClientes = document.getElementById('lista-clientes');
    const sugBox = document.getElementById('cli-search-suggestions');
    if (!listaClientes) return;

    const rawQuery = (document.getElementById('cli-search-input')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);
    const hasFilter = Boolean(activeClienteSummaryFilter) || Boolean(rawQuery);

    if (!hasFilter) {
        if (sugBox) {
            sugBox.innerHTML = '';
            sugBox.classList.add('hidden');
        }
        listaClientes.innerHTML = '<p class="text-xs text-inkMuted">Clique em um indicador acima ou digite o nome, e-mail ou CPF para consultar.</p>';
        return;
    }

    const matches = cachedClientes.filter((c) => {
        const isAtivo = c.ativo !== false;
        const temPlano = Boolean(c.plano_id);

        let summaryMatch = true;
        if (activeClienteSummaryFilter === 'ativo_com_plano') summaryMatch = isAtivo && temPlano;
        else if (activeClienteSummaryFilter === 'ativo_sem_plano') summaryMatch = isAtivo && !temPlano;
        else if (activeClienteSummaryFilter === 'inativo') summaryMatch = !isAtivo;

        if (!summaryMatch) return false;
        if (!rawQuery) return true;

        const nomeMatch = (c.nome || '').toLowerCase().includes(rawQuery);
        const emailMatch = (c.email || '').toLowerCase().includes(rawQuery);
        const cpfDigits = onlyDigits(c.cpf);
        const cpfMatch = digitQuery.length >= 1 && cpfDigits.includes(digitQuery);
        return nomeMatch || emailMatch || cpfMatch;
    });

    if (sugBox) {
        if (!rawQuery) {
            sugBox.innerHTML = '';
            sugBox.classList.add('hidden');
        } else if (matches.length === 0) {
            sugBox.innerHTML = '<div class="px-3.5 py-2.5 text-inkMuted">Nenhum paciente encontrado.</div>';
            sugBox.classList.remove('hidden');
        } else {
            sugBox.innerHTML = renderPatientSuggestionRows(matches, (c) => `selectClienteSearchSuggestion('${c.id}')`);
            sugBox.classList.remove('hidden');
        }
    }

    if (matches.length === 0) {
        listaClientes.innerHTML = '<p class="text-xs text-inkMuted">Nenhum cliente encontrado para esse filtro/busca.</p>';
        return;
    }

    listaClientes.innerHTML = matches.map((c) => {
        const isAtivo = c.ativo !== false;
        const b = getClientAllBalances(c);
        const nascBR = formatBirthDateBR(c.data_nascimento);

        const infoChips = [
            c.cpf ? `CPF: ${c.cpf}` : null,
            nascBR ? `Nasc.: ${nascBR}` : null,
            c.telefone ? `Tel: ${c.telefone}` : null,
            c.email ? `E-mail: ${c.email}` : null,
            c.contato_emergencia ? `Emergência: ${c.contato_emergencia}` : null,
            c.endereco ? `End.: ${c.endereco}` : null,
            c.observacoes_clinicas ? `Obs.: ${c.observacoes_clinicas}` : null
        ].filter(Boolean);

        return `
            <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3.5 rounded-2xl bg-cardLight/85 border border-borderWarm space-y-2 lg:space-y-0">
                <div class="space-y-1.5 min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                        <p class="font-bold text-oliveDark">${c.nome}</p>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${isAtivo ? 'bg-olive/15 text-oliveDark' : 'bg-blush/80 text-inkMuted'}">
                            ${isAtivo ? 'Ativo' : 'Inativo'}
                        </span>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-paper border border-borderWarm text-oliveDark">
                            Plano: ${c.plans?.nome || 'Sem plano'}
                        </span>
                    </div>

                    <div class="flex flex-wrap gap-1.5 text-[11px] text-inkMuted">
                        ${infoChips.map((chip) => `<span class="px-2 py-0.5 rounded-lg bg-paper/80 border border-borderWarm/70">${chip}</span>`).join('')}
                    </div>

                    <div class="flex flex-wrap gap-2 pt-0.5 text-[11px]">
                        <span class="px-2.5 py-1 rounded-xl bg-paper border border-borderWarm text-oliveDark">
                            <strong>Pilates:</strong> ${b.pilates} sess. disp.
                        </span>
                        <span class="px-2.5 py-1 rounded-xl bg-paper border border-borderWarm text-oliveDark">
                            <strong>Homecare:</strong> ${b.homecare} sess. disp.
                        </span>
                        <span class="px-2.5 py-1 rounded-xl bg-paper border border-borderWarm text-oliveDark">
                            <strong>Clínico:</strong> ${b.clinica} sess. disp.
                        </span>
                    </div>
                </div>

                <div class="flex flex-wrap items-center gap-2 self-start lg:self-center shrink-0">
                    <button type="button" onclick="startEditClient('${c.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-paper hover:bg-blush/70 text-oliveDark border border-borderWarm text-xs font-semibold transition">
                        <i class="fa-solid fa-pen mr-1"></i> Editar
                    </button>
                    <button type="button" onclick="toggleCadastroAtivo('clients', '${c.id}', ${isAtivo})" class="cursor-pointer px-3 py-1.5 rounded-xl bg-blush/70 text-oliveDark text-xs font-semibold hover:bg-petal transition">
                        ${isAtivo ? 'Inativar' : 'Reativar'}
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function filterTerapeutasList() {
    const listaTerapeutas = document.getElementById('lista-terapeutas');
    if (!listaTerapeutas) return;

    const rawQuery = (document.getElementById('ter-search-input')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);
    const hasFilter = Boolean(activeTerapeutaSummaryFilter) || Boolean(rawQuery);

    if (!hasFilter) {
        listaTerapeutas.innerHTML = '<p class="text-xs text-inkMuted">Clique em um indicador acima ou digite o nome, CREFITO ou CPF para consultar.</p>';
        return;
    }

    const matches = cachedTerapeutas.filter((t) => {
        const isAtivo = t.ativo !== false;

        let summaryMatch = true;
        if (activeTerapeutaSummaryFilter === 'ativo') summaryMatch = isAtivo;
        else if (activeTerapeutaSummaryFilter === 'inativo') summaryMatch = !isAtivo;

        if (!summaryMatch) return false;
        if (!rawQuery) return true;

        const nomeMatch = (t.nome || '').toLowerCase().includes(rawQuery);
        const crefitoMatch = (t.crefito || '').toLowerCase().includes(rawQuery);
        const cpfMatch = digitQuery.length >= 1 && onlyDigits(t.cpf).includes(digitQuery);
        return nomeMatch || crefitoMatch || cpfMatch;
    });

    if (matches.length === 0) {
        listaTerapeutas.innerHTML = '<p class="text-xs text-inkMuted">Nenhum terapeuta encontrado para esse filtro/busca.</p>';
        return;
    }

    listaTerapeutas.innerHTML = matches.map((t) => {
        const isAtivo = t.ativo !== false;
        return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-2xl bg-cardLight/80 border border-borderWarm">
                <div>
                    <div class="flex flex-wrap items-center gap-2">
                        <p class="font-bold text-oliveDark">${t.nome}</p>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${isAtivo ? 'bg-olive/15 text-oliveDark' : 'bg-blush/80 text-inkMuted'}">
                            ${isAtivo ? 'Ativo' : 'Inativo'}
                        </span>
                        ${t.is_adm ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-olive/15 text-oliveDark">ADM</span>' : ''}
                        ${t.cpf ? `<span class="text-[11px] text-inkMuted">CPF: ${t.cpf}</span>` : ''}
                    </div>
                    <p class="text-xs text-inkMuted">${t.email} ${t.crefito ? '• CREFITO: ' + t.crefito : ''} ${t.especialidades ? '• ' + t.especialidades : ''}</p>
                </div>
                <div class="flex items-center gap-2 self-start sm:self-center">
                    <button type="button" onclick="startEditTherapist('${t.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-paper hover:bg-blush/70 text-oliveDark border border-borderWarm text-xs font-semibold transition">
                        <i class="fa-solid fa-pen mr-1"></i> Editar
                    </button>
                    <button type="button" onclick="toggleCadastroAtivo('therapists', '${t.id}', ${isAtivo})" class="cursor-pointer px-3 py-1.5 rounded-xl bg-blush/70 text-oliveDark text-xs font-semibold hover:bg-petal">
                        ${isAtivo ? 'Inativar' : 'Reativar'}
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

async function loadCadastrosData() {
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;
    const cid = currentUserProfile.clinica_id;

    const { data: planos, error: errPlanos } = await supabaseClient
        .from('plans')
        .select('*')
        .eq('clinica_id', cid)
        .order('nome');

    if (errPlanos) console.error('Erro ao carregar planos:', errPlanos);
    cachedPlanos = planos || [];

    const listaPlanos = document.getElementById('lista-planos');
    if (listaPlanos) {
        listaPlanos.innerHTML = cachedPlanos.length === 0
            ? '<p class="text-xs text-inkMuted">Nenhum plano cadastrado.</p>'
            : cachedPlanos.map((p) => `
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-2xl bg-cardLight/80 border border-borderWarm">
                    <div>
                        <span class="text-[11px] font-bold uppercase text-olive">${getModalityLabel(p.modalidade)} • ${p.periodicidade}</span>
                        <p class="font-bold text-oliveDark">${p.nome}</p>
                        <p class="text-xs text-inkMuted">${p.qtd_sessoes} sessões • R$ ${Number(p.valor).toFixed(2).replace('.', ',')}</p>
                    </div>
                    <button type="button" onclick="deleteCadastroItem('plans', '${p.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-blush/70 text-oliveDark text-xs font-semibold hover:bg-petal self-start sm:self-center">
                        Excluir
                    </button>
                </div>
            `).join('');
    }

    const { data: terapeutas, error: errTer } = await supabaseClient
        .from('therapists')
        .select('*')
        .eq('clinica_id', cid)
        .order('nome');

    if (errTer) console.error('Erro ao carregar terapeutas:', errTer);
    cachedTerapeutas = terapeutas || [];

    const terTotal = cachedTerapeutas.length;
    const terAtivos = cachedTerapeutas.filter((t) => t.ativo !== false).length;
    const terInativos = terTotal - terAtivos;

    if (document.getElementById('ter-stat-total')) document.getElementById('ter-stat-total').textContent = terTotal;
    if (document.getElementById('ter-stat-ativos')) document.getElementById('ter-stat-ativos').textContent = terAtivos;
    if (document.getElementById('ter-stat-inativos')) document.getElementById('ter-stat-inativos').textContent = terInativos;

    filterTerapeutasList();

    const { data: clientes, error: errCli } = await supabaseClient
        .from('clients')
        .select('*, plans(nome, modalidade), therapists(nome)')
        .eq('clinica_id', cid)
        .order('nome');

    if (errCli) console.error('Erro ao carregar clientes:', errCli);
    cachedClientes = clientes || [];

    const cliTotal = cachedClientes.length;
    const cliAtivos = cachedClientes.filter((c) => c.ativo !== false);
    const cliComPlano = cliAtivos.filter((c) => Boolean(c.plano_id)).length;
    const cliSemPlano = cliAtivos.filter((c) => !c.plano_id).length;
    const cliInativos = cliTotal - cliAtivos.length;

    if (document.getElementById('cli-stat-total')) document.getElementById('cli-stat-total').textContent = cliTotal;
    if (document.getElementById('cli-stat-com-plano')) document.getElementById('cli-stat-com-plano').textContent = cliComPlano;
    if (document.getElementById('cli-stat-sem-plano')) document.getElementById('cli-stat-sem-plano').textContent = cliSemPlano;
    if (document.getElementById('cli-stat-inativos')) document.getElementById('cli-stat-inativos').textContent = cliInativos;

    filterClientesList();
}

async function handleSavePlan(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    const { error } = await supabaseClient.from('plans').insert({
        clinica_id: currentUserProfile.clinica_id,
        nome: document.getElementById('pla-nome').value.trim(),
        modalidade: normalizeModality(document.getElementById('pla-modalidade').value),
        qtd_sessoes: Number(document.getElementById('pla-sessoes').value) || 1,
        valor: Number(document.getElementById('pla-valor').value) || 0,
        periodicidade: document.getElementById('pla-periodicidade').value
    });

    if (error) {
        showCadastroFeedback('pla-feedback', 'Erro ao salvar plano: ' + error.message, true);
        return;
    }

    document.getElementById('form-cad-plano').reset();
    showCadastroFeedback('pla-feedback', 'Plano cadastrado com sucesso!');
    loadCadastrosData();
}

async function handleSaveTherapist(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    const email = document.getElementById('ter-email').value.trim().toLowerCase();
    const isAdm = document.getElementById('ter-is-adm').checked;
    const cpf = document.getElementById('ter-cpf')?.value.trim() || null;

    const payload = {
        clinica_id: currentUserProfile.clinica_id,
        nome: document.getElementById('ter-nome').value.trim(),
        email,
        telefone: document.getElementById('ter-telefone').value.trim() || null,
        crefito: document.getElementById('ter-crefito').value.trim() || null,
        especialidades: document.getElementById('ter-especialidades').value.trim() || null,
        is_adm: isAdm
    };
    if (!editingTherapistId) payload.ativo = true;
    if (cpf) payload.cpf = cpf;

    let result;
    if (editingTherapistId) {
        result = await supabaseClient.from('therapists').update(payload).eq('id', editingTherapistId);
        if (result.error && cpf && result.error.message?.includes('cpf')) {
            delete payload.cpf;
            result = await supabaseClient.from('therapists').update(payload).eq('id', editingTherapistId);
        }
    } else {
        result = await supabaseClient.from('therapists').insert(payload);
        if (result.error && cpf && result.error.message?.includes('cpf')) {
            delete payload.cpf;
            result = await supabaseClient.from('therapists').insert(payload);
        }
    }

    if (result.error) {
        showCadastroFeedback('ter-feedback', 'Erro ao salvar terapeuta: ' + result.error.message, true);
        return;
    }

    await supabaseClient
        .from('profiles')
        .update({ is_adm: isAdm, tipo_perfil: 'terapeuta' })
        .eq('email', email)
        .neq('tipo_perfil', 'super_adm');

    const wasEditing = Boolean(editingTherapistId);
    cancelCadastroEdit('therapist');
    showCadastroFeedback('ter-feedback', wasEditing ? 'Terapeuta atualizado com sucesso!' : 'Terapeuta cadastrado com sucesso!');
    loadCadastrosData();
}

async function handleSaveClient(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    const cpf = document.getElementById('cli-cpf')?.value.trim() || null;
    const dataNascimento = document.getElementById('cli-data-nascimento')?.value || null;
    const contatoEmergencia = document.getElementById('cli-contato-emergencia')?.value.trim() || null;

    const payload = {
        clinica_id: currentUserProfile.clinica_id,
        nome: document.getElementById('cli-nome').value.trim(),
        email: document.getElementById('cli-email').value.trim().toLowerCase(),
        telefone: document.getElementById('cli-telefone').value.trim() || null,
        data_nascimento: dataNascimento,
        contato_emergencia: contatoEmergencia,
        endereco: document.getElementById('cli-endereco').value.trim() || null,
        observacoes_clinicas: document.getElementById('cli-obs').value.trim() || null
    };

    if (!editingClientId) {
        payload.ativo = true;
        payload.sessoes_pilates = 0;
        payload.sessoes_homecare = 0;
        payload.sessoes_clinica = 0;
    } else if (pendingZeroClientData) {
        payload.plano_id = null;
        payload.sessoes_pilates = 0;
        payload.sessoes_homecare = 0;
        payload.sessoes_clinica = 0;
    }

    if (cpf) payload.cpf = cpf;

    let result;
    if (editingClientId) {
        result = await supabaseClient.from('clients').update(payload).eq('id', editingClientId);
        if (result.error && cpf && result.error.message?.includes('cpf')) {
            delete payload.cpf;
            result = await supabaseClient.from('clients').update(payload).eq('id', editingClientId);
        }
    } else {
        result = await supabaseClient.from('clients').insert(payload);
        if (result.error && cpf && result.error.message?.includes('cpf')) {
            delete payload.cpf;
            result = await supabaseClient.from('clients').insert(payload);
        }
    }

    if (result.error) {
        showCadastroFeedback('cli-feedback', 'Erro ao salvar cliente: ' + result.error.message, true);
        return;
    }

    const wasEditing = Boolean(editingClientId);
    cancelCadastroEdit('client');
    showCadastroFeedback('cli-feedback', wasEditing ? 'Cliente atualizado com sucesso!' : 'Cliente cadastrado com sucesso!');
    loadCadastrosData();
}

async function deleteCadastroItem(table, id) {
    if (!supabaseClient) return;
    await supabaseClient.from(table).delete().eq('id', id);
    loadCadastrosData();
}


/* ==========================================================================
   8. GESTÃO DE POSTS E CONTEÚDOS (VITRINE PÚBLICA E VALIDADE DE 90 DIAS)
   ========================================================================== */

async function handleCreatePost(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    const rede = document.getElementById('post-network').value;
    const titulo = document.getElementById('post-title').value.trim();
    const url = document.getElementById('post-url').value.trim();
    const btn = document.getElementById('post-submit-btn');
    const feedback = document.getElementById('post-feedback');

    if (url.includes('lnkd.in/')) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-plus mr-1"></i> Publicar na Vitrine (90 dias)';
        feedback.textContent = 'Este é um link encurtado (lnkd.in). Abra-o no navegador e copie o endereço completo (linkedin.com/posts/...) da barra superior para que a publicação apareça incorporada na página.';
        feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
        feedback.classList.remove('hidden');
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Publicando...';
    feedback.classList.add('hidden');

    const { error } = await supabaseClient.from('posts').insert({
        clinica_id: currentUserProfile.clinica_id,
        rede_social: rede,
        titulo: titulo || null,
        url_post: url
    });

    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-plus mr-1"></i> Publicar na Vitrine (90 dias)';

    if (error) {
        feedback.textContent = 'Erro ao publicar conteúdo: ' + error.message;
        feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
    } else {
        feedback.textContent = 'Post publicado com sucesso! Ele ficará disponível na vitrine por 90 dias.';
        feedback.className = 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
        document.getElementById('new-post-form').reset();
        loadAdminPosts();
        loadPublicPosts();
    }
    feedback.classList.remove('hidden');
}

async function loadAdminPosts() {
    const listEl = document.getElementById('admin-posts-list');
    if (!listEl || !supabaseClient) return;

    await purgeExpiredPostsInDb();

    let query = supabaseClient
        .from('posts')
        .select('id, clinica_id, rede_social, titulo, url_post, created_at, expires_at')
        .order('created_at', { ascending: false });

    if (currentUserProfile?.clinica_id && currentUserProfile?.tipo_perfil !== 'super_adm') {
        query = query.eq('clinica_id', currentUserProfile.clinica_id);
    }

    const { data: posts, error } = await query;

    if (error) {
        listEl.innerHTML = `<p class="text-xs text-oliveDark">Erro ao carregar posts: ${error.message}</p>`;
        return;
    }

    const activePosts = (posts || []).filter(
        (p) => !p.expires_at || new Date(p.expires_at).getTime() > Date.now()
    );

    if (activePosts.length === 0) {
        listEl.innerHTML = '<p class="text-xs text-inkMuted">Nenhum post ativo no momento.</p>';
        return;
    }

    listEl.innerHTML = activePosts.map((p) => {
        const diasRestantes = p.expires_at
            ? Math.max(1, Math.ceil((new Date(p.expires_at) - new Date()) / (1000 * 60 * 60 * 24)))
            : 90;

        return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-cardLight/80 border border-borderWarm">
                <div class="space-y-0.5">
                    <span class="text-[11px] font-bold uppercase text-olive">${p.rede_social} • Expira em ${diasRestantes} dias</span>
                    <p class="font-bold text-oliveDark">${p.titulo || p.url_post}</p>
                    <a href="${p.url_post}" target="_blank" rel="noopener noreferrer" class="text-xs text-olive underline break-all">${p.url_post}</a>
                </div>
                <button type="button" onclick="deletePost('${p.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-blush/70 text-oliveDark text-xs font-semibold hover:bg-petal transition self-start sm:self-center">
                    <i class="fa-solid fa-trash mr-1"></i> Excluir
                </button>
            </div>
        `;
    }).join('');
}

async function deletePost(postId) {
    if (!supabaseClient) return;
    await supabaseClient.from('posts').delete().eq('id', postId);
    loadAdminPosts();
    loadPublicPosts();
}

function buildSocialEmbedUrl(rede, rawUrl) {
    try {
        const cleanUrl = rawUrl.split('?')[0].replace(/\/+$/, '');

        if (rede === 'linkedin') {
            if (cleanUrl.includes('/embed/feed/update/')) return rawUrl;
            const urnMatch = rawUrl.match(/urn:li:(activity|ugcPost|share):\d+/i);
            if (urnMatch) {
                return `https://www.linkedin.com/embed/feed/update/${urnMatch[0]}`;
            }
            const activityIdMatch = cleanUrl.match(/activity-(\d+)/i) || cleanUrl.match(/(\d{15,25})/);
            if (activityIdMatch) {
                return `https://www.linkedin.com/embed/feed/update/urn:li:activity:${activityIdMatch[1]}`;
            }
        }

        if (rede === 'instagram') {
            const igMatch = cleanUrl.match(/instagram\.com\/(p|reel|tv)\/([^/]+)/i);
            if (igMatch) {
                return `https://www.instagram.com/${igMatch[1]}/${igMatch[2]}/embed`;
            }
        }

        if (rede === 'facebook') {
            return `https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(rawUrl)}&show_text=true&width=500`;
        }
    } catch (e) {
        console.warn('Não foi possível converter URL para embed:', e);
    }
    return null;
}
async function loadPublicPosts() {
    const container = document.getElementById('blog-posts-container');
    if (!container || !supabaseClient) return;

    await purgeExpiredPostsInDb();

    const { data: posts, error } = await supabaseClient
        .from('posts')
        .select('id, clinica_id, rede_social, titulo, url_post, created_at, expires_at')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Erro ao carregar posts públicos:', error);
        return;
    }

    const activePosts = (posts || []).filter(
        (p) => !p.expires_at || new Date(p.expires_at).getTime() > Date.now()
    );

    if (activePosts.length === 0) {
        container.innerHTML = '';
        return;
    }

    const heights = {
        linkedin: 'h-[540px]',
        instagram: 'h-[580px]',
        facebook: 'h-[520px]'
    };

    const icons = {
        instagram: 'fa-brands fa-instagram',
        linkedin: 'fa-brands fa-linkedin',
        facebook: 'fa-brands fa-facebook'
    };

    container.innerHTML = activePosts.map((p) => {
        const embedUrl = typeof buildSocialEmbedUrl === 'function'
            ? buildSocialEmbedUrl(p.rede_social, p.url_post)
            : null;

        if (embedUrl) {
            return `
                <article class="break-inside-avoid bg-cardLight/85 rounded-3xl border border-borderWarm shadow-card-soft overflow-hidden">
                    <div class="px-5 py-3 flex items-center justify-between gap-2 border-b border-borderWarm/60 bg-paper/50">
                        <span class="text-xs font-bold uppercase text-olive">
                            <i class="${icons[p.rede_social] || 'fa-solid fa-share-nodes'} mr-1"></i> ${p.rede_social}
                        </span>
                        <a href="${p.url_post}" target="_blank" rel="noopener noreferrer" class="text-xs font-semibold text-olive hover:text-oliveDark inline-flex items-center gap-1">
                            <span>Abrir original</span>
                            <i class="fa-solid fa-arrow-up-right-from-square"></i>
                        </a>
                    </div>
                    ${p.titulo ? `<p class="px-5 pt-3 font-bold text-oliveDark text-xs sm:text-sm">${p.titulo}</p>` : ''}
                    <iframe
                        src="${embedUrl}"
                        class="w-full ${heights[p.rede_social] || 'h-[540px]'} border-0 bg-white"
                        loading="lazy"
                        allowfullscreen
                        title="${p.titulo || 'Publicação incorporada'}">
                    </iframe>
                </article>
            `;
        }

        return `
            <article class="break-inside-avoid p-5 rounded-3xl bg-cardLight/85 border border-borderWarm shadow-card-soft space-y-2">
                <div class="flex items-center justify-between text-xs text-olive font-bold uppercase">
                    <span><i class="${icons[p.rede_social] || 'fa-solid fa-share-nodes'} mr-1"></i> ${p.rede_social}</span>
                    <span>${new Date(p.created_at).toLocaleDateString('pt-BR')}</span>
                </div>
                <p class="font-bold text-oliveDark text-sm">${p.titulo || 'Publicação compartilhada'}</p>
                <a href="${p.url_post}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 text-xs font-semibold text-olive hover:text-oliveDark underline break-all">
                    <span>Acessar postagem</span>
                    <i class="fa-solid fa-arrow-up-right-from-square"></i>
                </a>
            </article>
        `;
    }).join('');
}


/* ==========================================================================
   9. MÓDULO DE AGENDA, AGENDAMENTO EM BLOCO E CONTROLE DE SESSÕES
   ========================================================================== */

let agendaStatusCache = {};
let agendaClientesCache = [];
let agendaScheduledByClientModCache = {};
let agendaItemsCache = [];
let agendaCalendarView = 'week';
let agendaSelectedDate = new Date();

function toDateInputValue(d) {
    const dt = new Date(d);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function sameCalendarDay(a, b) {
    const da = new Date(a);
    const db = new Date(b);
    return (
        da.getFullYear() === db.getFullYear() &&
        da.getMonth() === db.getMonth() &&
        da.getDate() === db.getDate()
    );
}

function setAgendaCalendarView(view) {
    agendaCalendarView = ['day', 'week', 'month'].includes(view) ? view : 'week';
    ['day', 'week', 'month'].forEach((v) => {
        const btn = document.getElementById(`ag-view-${v}`);
        if (!btn) return;
        const active = v === agendaCalendarView;
        btn.className = active
            ? 'cursor-pointer px-3 py-1.5 rounded-lg bg-oliveSageBtn text-white transition'
            : 'cursor-pointer px-3 py-1.5 rounded-lg text-oliveDark hover:bg-blush/60 transition';
    });
    renderAgendaCalendarView();
}

function goAgendaToday() {
    agendaSelectedDate = new Date();
    renderAgendaCalendarView();
}

function stepAgendaDate(direction) {
    const d = new Date(agendaSelectedDate);
    if (agendaCalendarView === 'day') {
        d.setDate(d.getDate() + direction);
    } else if (agendaCalendarView === 'week') {
        d.setDate(d.getDate() + direction * 7);
    } else {
        d.setMonth(d.getMonth() + direction);
    }
    agendaSelectedDate = d;
    renderAgendaCalendarView();
}

function onAgendaCalendarDateChange(val) {
    if (!val) return;
    const [y, m, d] = val.split('-').map(Number);
    agendaSelectedDate = new Date(y, (m || 1) - 1, d || 1);
    renderAgendaCalendarView();
}

function selectCalendarDay(isoDateStr) {
    const [y, m, d] = isoDateStr.split('-').map(Number);
    agendaSelectedDate = new Date(y, (m || 1) - 1, d || 1);
    setAgendaCalendarView('day');
}

async function requestClientReschedule(appointmentId) {
    if (!supabaseClient || !appointmentId) return;
    const current = agendaItemsCache.find((a) => a.id === appointmentId);
    const note = prompt('Informe o horário ou motivo para solicitar remarcação:');
    if (!note || !note.trim()) return;

    const nextObs = [current?.observacoes, `Solicitação de remarcação: ${note.trim()}`]
        .filter(Boolean)
        .join(' | ');

    const { error } = await supabaseClient
        .from('appointments')
        .update({ observacoes: nextObs })
        .eq('id', appointmentId);

    if (error) {
        alert('Não foi possível registrar a solicitação: ' + error.message);
        return;
    }
    alert('Solicitação de remarcação enviada!');
    await loadAgendaData();
}

async function quickRescheduleAppointment(appointmentId, currentIso) {
    if (!supabaseClient || !appointmentId) return;
    const base = currentIso ? new Date(currentIso) : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const suggested = `${base.getFullYear()}-${pad(base.getMonth() + 1)}-${pad(base.getDate())}T${pad(base.getHours())}:${pad(base.getMinutes())}`;

    const novoValor = prompt('Nova data e hora (AAAA-MM-DDTHH:MM):', suggested);
    if (!novoValor) return;

    const parsed = new Date(novoValor);
    if (Number.isNaN(parsed.getTime()) || isPastDateTime(parsed)) {
        alert('Informe uma data e hora válida a partir de agora.');
        return;
    }

    const { error } = await supabaseClient
        .from('appointments')
        .update({ data_hora: parsed.toISOString(), status: 'agendado' })
        .eq('id', appointmentId);

    if (error) {
        alert('Erro ao remarcar: ' + error.message);
        return;
    }
    await loadAgendaData();
}

function renderAppointmentCardItem(item, isClienteRole, canManage) {
    const dtObj = new Date(item.data_hora);
    const dataStr = dtObj.toLocaleDateString('pt-BR');
    const horaStr = dtObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const mod = normalizeModality(item.modalidade);

    if (isClienteRole) {
        return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-cardLight/90 border border-borderWarm">
                <div>
                    <p class="font-bold text-oliveDark">${dataStr} às ${horaStr}</p>
                    <p class="text-xs text-inkMuted">${getModalityLabel(mod)} • ${item.status}</p>
                </div>
            </div>
        `;
    }

    const saldoDisp = getClientModalityBalance(item.clients, mod);
    const agendadosMod = agendaScheduledByClientModCache[`${item.client_id}::${mod}`] || 0;

    return `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-cardLight/85 border border-borderWarm">
            <div>
                <span class="text-[11px] font-bold uppercase text-olive">${getModalityLabel(mod)} • ${item.status}</span>
                <p class="font-bold text-oliveDark mt-0.5">${dataStr} às ${horaStr} — ${item.clients?.nome || 'Cliente'}</p>
                <p class="text-xs text-inkMuted">
                    Fisioterapeuta: ${item.therapists?.nome || 'A definir'} • Saldo disp.: ${saldoDisp} • Agendados: ${agendadosMod}
                    ${item.observacoes ? ' • ' + item.observacoes : ''}
                </p>
            </div>
            ${canManage ? `
                <div class="flex flex-wrap items-center gap-2 self-start sm:self-center">
                    <button type="button" onclick="quickRescheduleAppointment('${item.id}', '${item.data_hora}')" class="cursor-pointer px-2.5 py-1.5 rounded-xl bg-paper hover:bg-blush/70 border border-borderWarm text-xs font-semibold text-oliveDark transition">
                        Remarcar
                    </button>
                    <select onchange="updateAppointmentStatus('${item.id}', '${item.client_id || ''}', this.value, '${mod}')" class="px-2.5 py-1.5 rounded-xl bg-paper border border-borderWarm text-xs font-semibold text-oliveDark">
                        <option value="agendado" ${item.status === 'agendado' ? 'selected' : ''}>Agendado</option>
                        <option value="remarcado" ${item.status === 'remarcado' ? 'selected' : ''}>Remarcado</option>
                        <option value="falta_sem_aviso" ${item.status === 'falta_sem_aviso' ? 'selected' : ''}>Falta sem aviso</option>
                        <option value="realizado" ${item.status === 'realizado' ? 'selected' : ''}>Realizado</option>
                    </select>
                </div>
            ` : ''}
        </div>
    `;
}

function renderAgendaCalendarView() {
    const listaEl = document.getElementById('lista-agenda');
    const labelEl = document.getElementById('agenda-period-label');
    const dateInput = document.getElementById('ag-calendar-date');
    if (!listaEl) return;

    if (dateInput) {
        dateInput.value = toDateInputValue(agendaSelectedDate);
    }

    const isClienteRole = currentUserProfile?.tipo_perfil === 'cliente';
    const canManage = canManageAgenda();
    const filtroMod = document.getElementById('ag-filtro-modalidade')?.value;
    const modAtiva = (filtroMod && filtroMod !== 'todas') ? normalizeModality(filtroMod) : null;

    const filteredItems = (agendaItemsCache || [])
        .filter((item) => (!modAtiva || normalizeModality(item.modalidade) === modAtiva))
        .sort((a, b) => new Date(a.data_hora) - new Date(b.data_hora));

    const base = new Date(agendaSelectedDate);

    if (agendaCalendarView === 'day') {
        if (labelEl) labelEl.textContent = `Dia: ${base.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}`;
        const dayItems = filteredItems.filter((it) => sameCalendarDay(it.data_hora, base));
        listaEl.innerHTML = dayItems.length
            ? dayItems.map((it) => renderAppointmentCardItem(it, isClienteRole, canManage)).join('')
            : '<p class="text-xs text-inkMuted">Nenhum horário para este dia.</p>';
        return;
    }

    if (agendaCalendarView === 'week') {
        const startOfWeek = new Date(base);
        startOfWeek.setDate(base.getDate() - base.getDay());
        const days = Array.from({ length: 7 }, (_, idx) => {
            const d = new Date(startOfWeek);
            d.setDate(startOfWeek.getDate() + idx);
            return d;
        });

        const endOfWeek = days[6];
        if (labelEl) {
            labelEl.textContent = `Semana: ${days[0].toLocaleDateString('pt-BR')} a ${endOfWeek.toLocaleDateString('pt-BR')}`;
        }

        listaEl.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-7 gap-2.5">` + days.map((dayDate) => {
            const dayApps = filteredItems.filter((it) => sameCalendarDay(it.data_hora, dayDate));
            const isToday = sameCalendarDay(dayDate, new Date());
            return `
                <div class="p-3 rounded-2xl bg-cardLight/80 border ${isToday ? 'border-olive ring-1 ring-olive/40' : 'border-borderWarm'} space-y-2 min-h-[140px]">
                    <div class="flex items-center justify-between border-b border-borderWarm/60 pb-1.5">
                        <span class="text-[11px] font-bold uppercase text-oliveDark">${dayDate.toLocaleDateString('pt-BR', { weekday: 'short' })}</span>
                        <span class="text-xs font-bold text-olive">${dayDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span>
                    </div>
                    <div class="space-y-1.5">
                        ${dayApps.length ? dayApps.map((ap) => {
                            const h = new Date(ap.data_hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                            return `
                                <div class="p-2 rounded-xl bg-paper border border-borderWarm/80 text-[11px] space-y-1">
                                    <p class="font-bold text-oliveDark">${h} • ${getModalityLabel(ap.modalidade)}</p>
                                    ${!isClienteRole ? `<p class="text-inkMain truncate">${ap.clients?.nome || 'Cliente'}</p>` : ''}
                                    ${canManage ? `
                                        <div class="flex gap-1 pt-0.5">
                                            <button type="button" onclick="quickRescheduleAppointment('${ap.id}', '${ap.data_hora}')" class="cursor-pointer px-1.5 py-0.5 rounded bg-blush/70 text-[10px] font-semibold text-oliveDark">Remarcar</button>
                                        </div>
                                    ` : `
                                        <button type="button" onclick="requestClientReschedule('${item.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-blush/80 text-oliveDark text-xs font-semibold hover:bg-petal transition">
                                            Solicitar remarcação
                                        </button>
                                    `}
                                </div>
                            `;
                        }).join('') : '<p class="text-[11px] text-inkMuted">Livre</p>'}
                    </div>
                </div>
            `;
        }).join('') + `</div>`;
        return;
    }

    const year = base.getFullYear();
    const month = base.getMonth();
    if (labelEl) {
        labelEl.textContent = `Mês: ${base.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}`;
    }

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const leadingBlanks = firstDay.getDay();
    const totalDays = lastDay.getDate();

    const cells = [];
    for (let i = 0; i < leadingBlanks; i++) {
        cells.push(`<div class="p-2 rounded-xl bg-paper/40 border border-borderWarm/40 min-h-[82px]"></div>`);
    }

    for (let dayNum = 1; dayNum <= totalDays; dayNum++) {
        const cellDate = new Date(year, month, dayNum);
        const dayApps = filteredItems.filter((it) => sameCalendarDay(it.data_hora, cellDate));
        const isoStr = toDateInputValue(cellDate);

        cells.push(`
            <button type="button" onclick="selectCalendarDay('${isoStr}')" class="cursor-pointer text-left p-2 rounded-xl bg-cardLight/85 hover:bg-blush/50 border border-borderWarm min-h-[82px] flex flex-col justify-between transition">
                <span class="text-xs font-bold text-oliveDark">${dayNum}</span>
                <div class="space-y-0.5 mt-1">
                    ${dayApps.slice(0, 2).map((ap) => {
                        const h = new Date(ap.data_hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                        return `<div class="text-[10px] px-1.5 py-0.5 rounded bg-olive/15 text-oliveDark truncate">${h}${!isClienteRole && ap.clients?.nome ? ' • ' + ap.clients.nome : ''}</div>`;
                    }).join('')}
                    ${dayApps.length > 2 ? `<div class="text-[10px] font-semibold text-olive">+${dayApps.length - 2} horário(s)</div>` : ''}
                </div>
            </button>
        `);
    }

    listaEl.innerHTML = `<div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">${cells.join('')}</div>`;
}

function toggleAgendaBatchFields() {
    const checkbox =
        document.getElementById('ag-lote-toggle') ||
        document.getElementById('ag-toggle-lote');
    const box = document.getElementById('ag-batch-fields');
    if (!box) return;

    const checked = Boolean(checkbox?.checked);
    box.classList.toggle('hidden', !checked);
}

function goToAgendaForClient(clientId) {
    if (!clientId) return;
    pendingAgendaClientId = clientId;
    switchSystemTab('agenda');
}

function getAgendaSelectedModality() {
    const modSelect = document.getElementById('ag-modalidade')?.value;
    if (modSelect) return normalizeModality(modSelect);
    const filtroMod = document.getElementById('ag-filtro-modalidade')?.value;
    if (filtroMod && filtroMod !== 'todas') return normalizeModality(filtroMod);
    return 'pilates';
}

function updateAgendaSelectedPatientCard() {
    const clientId = document.getElementById('ag-cliente-id')?.value;
    const mod = getAgendaSelectedModality();
    const cli = agendaClientesCache.find((c) => c.id === clientId) || null;
    const scheduledCount = clientId
        ? (agendaScheduledByClientModCache[`${clientId}::${mod}`] || 0)
        : 0;

    renderStandardPatientSummaryCard('ag-patient-summary-card', cli, {
        activeModality: mod,
        scheduledCount
    });
}

function onAgendaModalityChange() {
    const mod = getAgendaSelectedModality();
    const loteMod = document.getElementById('ag-lote-modalidade');
    if (loteMod) loteMod.value = mod;
    updateAgendaSelectedPatientCard();
}

function selectAgendaClientSuggestion(clientId) {
    const hiddenId = document.getElementById('ag-cliente-id');
    const sugBox = document.getElementById('ag-cliente-suggestions');
    const searchInput = document.getElementById('ag-cliente-search');
    const cli = agendaClientesCache.find((c) => c.id === clientId);

    if (hiddenId) hiddenId.value = clientId;
    if (searchInput && cli) searchInput.value = cli.nome;
    if (sugBox) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
    }
    updateAgendaSelectedPatientCard();
}

function filterAgendaClients() {
    const hiddenId = document.getElementById('ag-cliente-id');
    const sugBox = document.getElementById('ag-cliente-suggestions');
    if (!sugBox) return;

    if (pendingAgendaClientId) {
        const pat = agendaClientesCache.find((c) => c.id === pendingAgendaClientId);
        if (hiddenId) hiddenId.value = pendingAgendaClientId;
        const searchInput = document.getElementById('ag-cliente-search');
        if (pat && searchInput) searchInput.value = pat.nome;
        pendingAgendaClientId = null;
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
        updateAgendaSelectedPatientCard();
        return;
    }

    if (hiddenId) hiddenId.value = '';
    updateAgendaSelectedPatientCard();

    const rawQuery = (document.getElementById('ag-cliente-search')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);

    if (!rawQuery) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
        return;
    }

    const filtered = agendaClientesCache.filter((c) => {
        const nomeMatch = (c.nome || '').toLowerCase().includes(rawQuery);
        const cpfMatch = digitQuery.length >= 1 && onlyDigits(c.cpf).includes(digitQuery);
        return nomeMatch || cpfMatch;
    });

    if (filtered.length === 0) {
        sugBox.innerHTML = '<div class="px-3.5 py-2.5 text-inkMuted">Nenhum paciente encontrado.</div>';
        sugBox.classList.remove('hidden');
        return;
    }

    sugBox.innerHTML = renderPatientSuggestionRows(filtered, (c) => `selectAgendaClientSuggestion('${c.id}')`);
    sugBox.classList.remove('hidden');
}

async function loadAgendaData() {
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;
    const cid = currentUserProfile.clinica_id;
    applyAgendaPermissionsForRole();

    const [{ data: clientes }, { data: terapeutas }, { data: allScheduled }] = await Promise.all([
        supabaseClient
            .from('clients')
            .select('*, plans(nome, modalidade)')
            .eq('clinica_id', cid)
            .order('nome'),
        supabaseClient
            .from('therapists')
            .select('id, nome, ativo')
            .eq('clinica_id', cid)
            .order('nome'),
        supabaseClient
            .from('appointments')
            .select('client_id, modalidade')
            .eq('clinica_id', cid)
            .eq('status', 'agendado')
    ]);

    agendaClientesCache = (clientes || []).filter((c) => c.ativo !== false);

    const agendadosPorClienteMod = {};
    (allScheduled || []).forEach((ap) => {
        if (!ap.client_id) return;
        const m = normalizeModality(ap.modalidade);
        const key = `${ap.client_id}::${m}`;
        agendadosPorClienteMod[key] = (agendadosPorClienteMod[key] || 0) + 1;
    });
    agendaScheduledByClientModCache = agendadosPorClienteMod;

    filterAgendaClients();

    const selTer = document.getElementById('ag-terapeuta-id');
    if (selTer) {
        selTer.innerHTML = '<option value="">Selecionar fisioterapeuta...</option>' +
            (terapeutas || [])
                .filter((t) => t.ativo !== false)
                .map((t) => `<option value="${t.id}">${t.nome}</option>`).join('');
    }

    const selLoteTer = document.getElementById('ag-lote-terapeuta-id');
    if (selLoteTer) {
        selLoteTer.innerHTML = '<option value="">Selecionar fisioterapeuta...</option>' +
            (terapeutas || [])
                .filter((t) => t.ativo !== false)
                .map((t) => `<option value="${t.id}">${t.nome}</option>`).join('');
    }

    let query = supabaseClient
        .from('appointments')
        .select('*, clients(*, plans(nome, modalidade)), therapists(nome)')
        .eq('clinica_id', cid)
        .order('data_hora', { ascending: true });

    if (currentUserProfile?.tipo_perfil === 'cliente') {
        const { data: { session } } = await supabaseClient.auth.getSession();
        const myClient = (clientes || []).find((c) => c.profile_id === session?.user?.id);
        if (myClient?.id) {
            query = query.eq('client_id', myClient.id);
        }
    }

    const { data: items, error } = await query;
    const listaEl = document.getElementById('lista-agenda');
    if (!listaEl) return;

    if (error) {
        listaEl.innerHTML = `<p class="text-xs text-oliveDark">Erro ao carregar agenda: ${error.message}</p>`;
        return;
    }

    agendaItemsCache = items || [];
    agendaStatusCache = {};
    agendaItemsCache.forEach((item) => {
        agendaStatusCache[item.id] = {
            status: item.status,
            clientId: item.client_id,
            therapistId: item.therapist_id,
            dataHora: item.data_hora,
            modalidade: normalizeModality(item.modalidade)
        };
    });

    renderAgendaCalendarView();
}

async function adjustClientSessionBalance(clientId, oldStatus, newStatus, modalidade = 'pilates') {
    if (!clientId || oldStatus === newStatus) return;
    const mod = normalizeModality(modalidade);

    const { data: client, error } = await supabaseClient
        .from('clients')
        .select('*')
        .eq('id', clientId)
        .single();

    if (error || !client) {
        console.error('Erro ao buscar cliente para ajustar saldo:', error);
        alert('Erro ao buscar saldo do cliente: ' + (error?.message || 'Cliente não encontrado'));
        return;
    }

    let saldo = getClientModalityBalance(client, mod);

    if (newStatus === 'remarcado') {
        if (oldStatus === 'agendado' || oldStatus === 'falta_sem_aviso') {
            saldo += 1;
        }
    } else if (oldStatus === 'remarcado' && (newStatus === 'agendado' || newStatus === 'falta_sem_aviso')) {
        saldo = Math.max(0, saldo - 1);
    }

    const { error: errUpdate } = await supabaseClient
        .from('clients')
        .update({ [`sessoes_${mod}`]: saldo })
        .eq('id', clientId);

    if (errUpdate) {
        console.error('Erro ao atualizar saldo do cliente:', errUpdate);
        alert('Erro ao atualizar saldo de sessões: ' + errUpdate.message);
    }
}

async function getClientSchedulableCapacity(clientId, modalidade = null) {
    if (!supabaseClient || !clientId) return 0;
    const mod = normalizeModality(modalidade);

    const { data: client } = await supabaseClient
        .from('clients')
        .select('sessoes_pilates, sessoes_homecare, sessoes_clinica')
        .eq('id', clientId)
        .single();

    return getClientModalityBalance(client, mod);
}

// Consome uma única vez a quantidade total inserida no lote para evitar superconsumo
async function consumeSessionOrReplacementOnSchedule(clientId, modalidade = 'pilates', count = 1) {
    if (!clientId || count <= 0) return;
    const mod = normalizeModality(modalidade);

    const { data: client, error } = await supabaseClient
        .from('clients')
        .select('sessoes_pilates, sessoes_homecare, sessoes_clinica')
        .eq('id', clientId)
        .single();

    if (error || !client) return;

    const saldoAtual = getClientModalityBalance(client, mod);
    const novoSaldo = Math.max(0, saldoAtual - Number(count));

    await supabaseClient
        .from('clients')
        .update({ [`sessoes_${mod}`]: novoSaldo })
        .eq('id', clientId);
}

async function scheduleBatchForClient({
    clientId,
    therapistId,
    modalidade = 'pilates',
    startDateStr,
    timeStr,
    weekdays = [],
    maxSessions = null,
    maxCapacity = 3,
    observacoes = 'Agendamento em bloco'
}) {
    const capacidadeMaxima = Math.max(1, Number(maxCapacity || 3));

    if (!supabaseClient || !currentUserProfile?.clinica_id) {
        return { ok: false, message: 'Sessão ou clínica não identificada.' };
    }
    if (!clientId) {
        return { ok: false, message: 'Busque e selecione um paciente na caixa superior antes de aplicar em bloco.' };
    }
    if (!therapistId || !startDateStr || !timeStr || weekdays.length === 0) {
        return { ok: false, message: 'Preencha fisioterapeuta, data inicial, horário e ao menos um dia da semana.' };
    }

    const [y, m, d] = startDateStr.split('-').map(Number);
    const [hh, mm] = timeStr.split(':').map(Number);
    const firstSlotDate = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0);
    if (isPastDateTime(firstSlotDate)) {
        return {
            ok: false,
            message: 'Data ou horário anterior ao momento atual. Selecione uma data/hora a partir de agora.'
        };
    }

    const cid = currentUserProfile.clinica_id;
    const mod = normalizeModality(modalidade);
    const durMin = mod === 'homecare' ? 50 : 60;
    const vagasDisponiveis = await getClientSchedulableCapacity(clientId, mod);

    if (vagasDisponiveis <= 0) {
        return {
            ok: false,
            message: `Bloqueado: o paciente não possui saldo disponível para ${getModalityLabel(mod)}.`
        };
    }

    const limiteSessoes = maxSessions && Number(maxSessions) > 0
        ? Math.min(Number(maxSessions), vagasDisponiveis)
        : vagasDisponiveis;

    const { data: existingApps, error: errExisting } = await supabaseClient
        .from('appointments')
        .select('id, therapist_id, data_hora, modalidade, duracao_minutos, status')
        .eq('clinica_id', cid)
        .eq('therapist_id', therapistId)
        .neq('status', 'cancelado');

    if (errExisting) {
        console.error('Erro ao buscar agendamentos existentes:', errExisting);
        return { ok: false, message: 'Erro ao consultar horários existentes: ' + errExisting.message };
    }

    const activeApps = existingApps || [];
    const candidateSlots = buildRecurringSlots(startDateStr, timeStr, weekdays, limiteSessoes)
        .filter((dt) => !isPastDateTime(dt));

    const toInsert = [];
    const skippedFull = [];
    const blockedModality = [];
    const blockedHomecareWindow = [];

    for (const slotDate of candidateSlots) {
        if (toInsert.length >= limiteSessoes) break;

        const slotIso = slotDate.toISOString();
        const sameSlotApps = activeApps.filter((a) => a.data_hora === slotIso);

        if (sameSlotApps.some((a) => isIncompatibleModality(a.modalidade, mod))) {
            blockedModality.push(slotDate.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }));
            continue;
        }

        const conflictDt = findTherapistTimeConflict(activeApps, therapistId, mod, slotDate, durMin);
        if (conflictDt) {
            blockedHomecareWindow.push(slotDate.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }));
            continue;
        }

        if (sameSlotApps.length >= capacidadeMaxima) {
            skippedFull.push(slotDate.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }));
            continue;
        }

        toInsert.push({
            clinica_id: cid,
            client_id: clientId,
            therapist_id: therapistId,
            modalidade: mod,
            data_hora: slotIso,
            duracao_minutos: durMin,
            status: 'agendado',
            observacoes
        });
    }

    if (toInsert.length === 0) {
        return {
            ok: false,
            message: 'Nenhuma data foi agendada (verifique data/hora atual, limite por horário, janela -30m/+50m+30m do Homecare ou modalidade).'
        };
    }

    const { data: insertedApps, error: errInsert } = await supabaseClient
        .from('appointments')
        .insert(toInsert)
        .select('id');

    if (errInsert) {
        console.error('Erro ao inserir agendamentos em lote:', errInsert, toInsert);
        return { ok: false, message: 'Erro ao salvar sessões em bloco: ' + errInsert.message };
    }

    const qtdInserida = (insertedApps && insertedApps.length) || toInsert.length;
    await consumeSessionOrReplacementOnSchedule(clientId, mod, qtdInserida);

    let msg = `${qtdInserida} sessão(ões) de ${getModalityLabel(mod)} agendada(s) em bloco com sucesso.`;
    if (blockedHomecareWindow.length > 0) {
        msg += `\nBloqueado para este fisioterapeuta por janela Homecare (-30m / +50m atendimento + 30m retorno): ${blockedHomecareWindow.join(', ')}.`;
    }
    if (blockedModality.length > 0) {
        msg += `\nBloqueado por modalidade incompatível: ${blockedModality.join(', ')}.`;
    }
    if (skippedFull.length > 0) {
        msg += `\nHorário lotado (limite ${capacidadeMaxima}/horário): ${skippedFull.join(', ')}.`;
    }

    await loadAgendaData();
    return { ok: true, message: msg };
}

async function handleAgendaBatchSchedule(event) {
    if (event) event.preventDefault();
    const feedback = document.getElementById('ag-lote-feedback') || document.getElementById('ag-feedback');
    const clientId = document.getElementById('ag-cliente-id')?.value;
    const therapistId = document.getElementById('ag-lote-terapeuta-id')?.value || document.getElementById('ag-terapeuta-id')?.value;
    const modalidade = normalizeModality(document.getElementById('ag-lote-modalidade')?.value || document.getElementById('ag-modalidade')?.value || 'pilates');
    const startDateStr = document.getElementById('ag-lote-data-inicio')?.value;
    const timeStr = document.getElementById('ag-lote-hora')?.value;
    const qtdRaw = document.getElementById('ag-lote-qtd')?.value;
    const maxSessions = qtdRaw ? Number(qtdRaw) : null;
    const maxCapacity = Math.max(1, Number(document.getElementById('ag-lote-capacidade')?.value || 3));
    const weekdays = Array.from(document.querySelectorAll('input[name="ag-lote-dias"]:checked')).map((el) => Number(el.value));

    const result = await scheduleBatchForClient({
        clientId,
        therapistId,
        modalidade,
        startDateStr,
        timeStr,
        weekdays,
        maxSessions,
        maxCapacity,
        observacoes: 'Agendamento em bloco na agenda'
    });

    if (feedback) {
        feedback.textContent = result.message;
        feedback.className = result.ok
            ? 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium whitespace-pre-line'
            : 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium whitespace-pre-line';
        feedback.classList.remove('hidden');
    }

    if (result.ok) {
        const loteQtdEl = document.getElementById('ag-lote-qtd');
        if (loteQtdEl) loteQtdEl.value = '';
        document.querySelectorAll('input[name="ag-lote-dias"]').forEach((cb) => { cb.checked = false; });
        updateAgendaSelectedPatientCard();
    }
}

async function handleSaveAppointment(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    const feedback = document.getElementById('ag-feedback');
    const inicioRaw = document.getElementById('ag-inicio').value;
    if (!inicioRaw) return;

    const chosenDate = new Date(inicioRaw);
    if (isPastDateTime(chosenDate)) {
        if (feedback) {
            feedback.textContent = 'Data ou horário anterior ao momento atual. Escolha uma data/hora a partir de agora.';
            feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
            feedback.classList.remove('hidden');
        }
        return;
    }

    const inicioIso = chosenDate.toISOString();
    const clientId = document.getElementById('ag-cliente-id').value;
    const therapistId = document.getElementById('ag-terapeuta-id').value || null;
    const modalidade = normalizeModality(document.getElementById('ag-modalidade').value);
    const durMin = modalidade === 'homecare' ? 50 : 60;
    const rawStatus = document.getElementById('ag-status').value;
    const status = rawStatus === 'realizado' ? 'agendado' : rawStatus;

    if (!clientId) {
        if (feedback) {
            feedback.textContent = 'Busque e selecione um paciente na caixa superior antes de agendar.';
            feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
            feedback.classList.remove('hidden');
        }
        return;
    }

    if (therapistId && status === 'agendado') {
        const { data: therapistApps } = await supabaseClient
            .from('appointments')
            .select('id, therapist_id, data_hora, modalidade, duracao_minutos, status')
            .eq('clinica_id', currentUserProfile.clinica_id)
            .eq('therapist_id', therapistId)
            .neq('status', 'cancelado');

        const conflictDt = findTherapistTimeConflict(therapistApps || [], therapistId, modalidade, chosenDate, durMin);
        if (conflictDt) {
            const conflitoStr = conflictDt.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
            if (feedback) {
                feedback.textContent = `Conflito para este fisioterapeuta (janela Homecare -30m / +50m atendimento + 30m retorno): já existe atendimento às ${conflitoStr}.`;
                feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
                feedback.classList.remove('hidden');
            }
            return;
        }
    }

    if (status === 'agendado' || status === 'falta_sem_aviso') {
        const disponivel = await getClientSchedulableCapacity(clientId, modalidade);
        if (disponivel <= 0) {
            if (feedback) {
                feedback.textContent = `Saldo insuficiente para ${getModalityLabel(modalidade)}.`;
                feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
                feedback.classList.remove('hidden');
            }
            return;
        }
    }

    const { error } = await supabaseClient
        .from('appointments')
        .insert({
            clinica_id: currentUserProfile.clinica_id,
            client_id: clientId,
            therapist_id: therapistId,
            modalidade,
            data_hora: inicioIso,
            duracao_minutos: durMin,
            status,
            observacoes: document.getElementById('ag-obs').value.trim() || null
        });

    if (error) {
        console.error('Erro ao salvar agendamento:', error);
        if (feedback) {
            feedback.textContent = 'Erro ao agendar: ' + error.message;
            feedback.className = 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium';
            feedback.classList.remove('hidden');
        }
        return;
    }

    if (status === 'agendado' || status === 'falta_sem_aviso') {
        await consumeSessionOrReplacementOnSchedule(clientId, modalidade, 1);
    } else if (status === 'remarcado') {
        await adjustClientSessionBalance(clientId, 'agendado', 'remarcado', modalidade);
    }

    if (status === 'falta_sem_aviso') {
        await recordNoShowInEvolution({
            clientId,
            therapistId,
            dataHoraIso: inicioIso,
            modalidade
        });
    }

    document.getElementById('ag-inicio').value = '';
    document.getElementById('ag-obs').value = '';
    if (feedback) {
        feedback.textContent = 'Horário agendado com sucesso!';
        feedback.className = 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
        feedback.classList.remove('hidden');
    }
    await loadAgendaData();
}

async function updateAppointmentStatus(id, clientId, newStatus, modalidade = 'pilates') {
    if (!supabaseClient) return;
    const cached = agendaStatusCache[id] || {};
    const prevStatus = cached.status || 'agendado';
    const mod = normalizeModality(modalidade || cached.modalidade);

    const { data: updated, error } = await supabaseClient
        .from('appointments')
        .update({ status: newStatus })
        .eq('id', id)
        .select('id, status, client_id, therapist_id, data_hora, modalidade');

    if (error) {
        console.error('Erro ao atualizar status do agendamento:', error);
        alert('Erro ao alterar status: ' + error.message);
        await loadAgendaData();
        return;
    }

    if (!updated || updated.length === 0) {
        alert('Não foi possível salvar a alteração de status no banco.');
        await loadAgendaData();
        return;
    }

    const row = updated[0];
    const effectiveClientId = clientId || row.client_id;
    const effectiveMod = normalizeModality(row.modalidade || mod);

    agendaStatusCache[id] = {
        status: newStatus,
        clientId: effectiveClientId,
        therapistId: row.therapist_id || cached.therapistId || null,
        dataHora: row.data_hora || cached.dataHora || null,
        modalidade: effectiveMod
    };

    await adjustClientSessionBalance(effectiveClientId, prevStatus, newStatus, effectiveMod);

    if (newStatus === 'falta_sem_aviso') {
        await recordNoShowInEvolution({
            clientId: effectiveClientId,
            therapistId: row.therapist_id || cached.therapistId || null,
            dataHoraIso: row.data_hora || cached.dataHora || null,
            modalidade: effectiveMod
        });
    }

    await loadAgendaData();
}


/* ==========================================================================
   10. MÓDULO DE PRONTUÁRIO / ATENDIMENTO & EVOLUÇÃO CLÍNICA
   ========================================================================== */

let evolutionPatientsCache = [];
let currentEvolutionClientId = null;

function showEvolutionFeedback(msg, isError = false) {
    const el = document.getElementById('evo-feedback');
    if (!el) return;
    el.textContent = msg;
    el.className = isError
        ? 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium'
        : 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
    el.classList.remove('hidden');
}

function filterEvolutionPatients() {
    const sugBox = document.getElementById('evo-patient-suggestions');
    if (!sugBox) return;

    const rawQuery = (document.getElementById('evo-patient-search')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);

    if (!rawQuery) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
        return;
    }

    const activePatients = evolutionPatientsCache.filter((c) => c.ativo !== false);

    const matches = activePatients.filter((c) => {
        const nomeMatch = (c.nome || '').toLowerCase().includes(rawQuery);
        const cpfMatch = digitQuery.length >= 1 && onlyDigits(c.cpf).includes(digitQuery);
        return nomeMatch || cpfMatch;
    });

    if (matches.length === 0) {
        sugBox.innerHTML = '<div class="px-3 py-2 text-inkMuted">Nenhum paciente ativo encontrado.</div>';
        sugBox.classList.remove('hidden');
        return;
    }

    sugBox.innerHTML = matches.slice(0, 8).map((c) => {
        const cpfLabel = c.cpf ? ` • CPF ${c.cpf}` : '';
        return `
            <button type="button" onclick="selectEvolutionPatient('${c.id}')" class="cursor-pointer w-full text-left px-3 py-2 hover:bg-blush/60 text-oliveDark flex items-center justify-between gap-2 transition">
                <span class="font-semibold truncate">${c.nome}${cpfLabel}</span>
                <span class="text-[11px] text-olive shrink-0">Ativo</span>
            </button>
        `;
    }).join('');
    sugBox.classList.remove('hidden');
}

async function loadEvolutionData() {
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;
    const cid = currentUserProfile.clinica_id;

    const [{ data: clientes }, { data: terapeutas }] = await Promise.all([
        supabaseClient
            .from('clients')
            .select('*, plans(nome, modalidade)')
            .eq('clinica_id', cid)
            .neq('ativo', false)
            .order('nome'),
        supabaseClient
            .from('therapists')
            .select('id, nome, ativo')
            .eq('clinica_id', cid)
            .order('nome')
    ]);

    evolutionPatientsCache = (clientes || []).filter((c) => c.ativo !== false);

    const selTer = document.getElementById('evo-terapeuta-id');
    if (selTer) {
        selTer.innerHTML = '<option value="">Selecionar fisioterapeuta...</option>' +
            (terapeutas || [])
                .filter((t) => t.ativo !== false)
                .map((t) => `<option value="${t.id}">${t.nome}</option>`).join('');
    }

    if (currentEvolutionClientId) {
        const stillActive = evolutionPatientsCache.some((c) => c.id === currentEvolutionClientId);
        if (stillActive) {
            await selectEvolutionPatient(currentEvolutionClientId);
        } else {
            currentEvolutionClientId = null;
            renderStandardPatientSummaryCard('evo-selected-patient-card', null);
            const listEl = document.getElementById('lista-evolucoes');
            if (listEl) listEl.innerHTML = 'Selecione ou busque um paciente ativo acima para visualizar o histórico.';
        }
    }
}

async function selectEvolutionPatient(clientId) {
    if (!supabaseClient || !currentUserProfile?.clinica_id || !clientId) return;

    currentEvolutionClientId = clientId;
    const cid = currentUserProfile.clinica_id;

    const sugBox = document.getElementById('evo-patient-suggestions');
    const searchInput = document.getElementById('evo-patient-search');
    const pat = evolutionPatientsCache.find((c) => c.id === clientId);

    if (searchInput && pat) searchInput.value = pat.nome;
    if (sugBox) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
    }

    if (pat) {
        renderStandardPatientSummaryCard('evo-selected-patient-card', pat, {
            extraNote: pat.observacoes_clinicas
                ? `Observações gerais: ${pat.observacoes_clinicas}`
                : 'Sem observações gerais cadastradas.'
        });
    }

    const [{ data: apps }, { data: evolutions, error: errEvo }] = await Promise.all([
        supabaseClient
            .from('appointments')
            .select('id, data_hora, modalidade, status')
            .eq('clinica_id', cid)
            .eq('client_id', clientId)
            .order('data_hora', { ascending: false }),
        supabaseClient
            .from('evolutions')
            .select('id, tipo_registro, descricao_clinica, orientacoes_cliente, created_at, therapists(nome)')
            .eq('clinica_id', cid)
            .eq('client_id', clientId)
            .order('created_at', { ascending: false })
    ]);

    const selApp = document.getElementById('evo-appointment-id');
    if (selApp) {
        const agendados = (apps || []).filter(
            (a) => String(a.status || '').toLowerCase() === 'agendado'
        );
        selApp.innerHTML = '<option value="">Sem vínculo específico</option>' +
            agendados.map((a) => {
                const dt = new Date(a.data_hora).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
                return `<option value="${a.id}">${dt} • ${getModalityLabel(a.modalidade)} (${a.status})</option>`;
            }).join('');
    }

    const listEl = document.getElementById('lista-evolucoes');
    if (!listEl) return;

    if (errEvo) {
        listEl.innerHTML = `<p class="text-xs text-oliveDark">Erro ao carregar histórico: ${errEvo.message}</p>`;
        return;
    }

    if (!evolutions || evolutions.length === 0) {
        listEl.innerHTML = '<p class="text-xs text-inkMuted">Nenhum registro clínico encontrado para este paciente ainda.</p>';
        return;
    }

    const tipoLabels = {
        avaliacao_inicial: 'Avaliação Inicial',
        evolucao: 'Evolução de Atendimento',
        alta: 'Alta / Encerramento'
    };

    listEl.innerHTML = evolutions.map((ev) => {
        const dt = new Date(ev.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
        const tipoTexto = tipoLabels[ev.tipo_registro] || ev.tipo_registro;
        return `
            <article class="p-4 rounded-2xl bg-cardLight/85 border border-borderWarm space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-olive/15 text-oliveDark">${tipoTexto}</span>
                        <span class="text-xs font-semibold text-oliveDark">${dt}</span>
                        ${ev.therapists?.nome ? `<span class="text-xs text-inkMuted">• Fisioterapeuta: ${ev.therapists.nome}</span>` : ''}
                    </div>
                    <button type="button" onclick="deleteEvolutionItem('${ev.id}')" class="cursor-pointer px-2.5 py-1 rounded-xl bg-blush/70 text-oliveDark text-xs font-semibold hover:bg-petal transition">
                        Excluir
                    </button>
                </div>
                <p class="text-inkMain whitespace-pre-line">${ev.descricao_clinica}</p>
                ${ev.orientacoes_cliente ? `<p class="text-xs text-olive font-medium pt-1 border-t border-borderWarm/60">Orientações: ${ev.orientacoes_cliente}</p>` : ''}
            </article>
        `;
    }).join('');
}

async function handleSaveEvolution(event) {
    event.preventDefault();
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;

    if (!currentEvolutionClientId) {
        showEvolutionFeedback('Selecione ou busque um paciente antes de salvar o prontuário.', true);
        return;
    }

    const therapistId = document.getElementById('evo-terapeuta-id').value || null;
    const appointmentId = document.getElementById('evo-appointment-id').value || null;
    const tipoRegistro = document.getElementById('evo-tipo-registro').value;
    const descricaoClinica = document.getElementById('evo-descricao-clinica').value.trim();
    const orientacoesCliente = document.getElementById('evo-orientacoes-cliente').value.trim() || null;

    const { error } = await supabaseClient.from('evolutions').insert({
        clinica_id: currentUserProfile.clinica_id,
        client_id: currentEvolutionClientId,
        therapist_id: therapistId,
        tipo_registro: tipoRegistro,
        descricao_clinica: descricaoClinica,
        orientacoes_cliente: orientacoesCliente
    });

    if (error) {
        showEvolutionFeedback('Erro ao salvar no prontuário: ' + error.message, true);
        return;
    }

    if (appointmentId) {
        await supabaseClient
            .from('appointments')
            .update({ status: 'realizado' })
            .eq('id', appointmentId);
    }

    document.getElementById('form-cad-evolucao').reset();
    showEvolutionFeedback('Registro salvo no prontuário com sucesso!');
    await selectEvolutionPatient(currentEvolutionClientId);
}

async function deleteEvolutionItem(evolutionId) {
    if (!supabaseClient || !evolutionId) return;
    const { error } = await supabaseClient.from('evolutions').delete().eq('id', evolutionId);
    if (error) {
        alert('Erro ao excluir registro: ' + error.message);
        return;
    }
    if (currentEvolutionClientId) {
        await selectEvolutionPatient(currentEvolutionClientId);
    }
}

/* ==========================================================================
   11. MÓDULO FINANCEIRO (`payments`) E FLUXO UNIFICADO DE PLANOS
   ========================================================================== */

let financeiroPatientsCache = [];
let financeiroPlansCache = [];
let financeiroPaymentsCache = [];
let financeiroClientProfileRecord = null;
let financeiroClientPlanHistory = [];

function formatCurrencyBRL(value) {
    const num = Number(value || 0);
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function isAdminOrMaster() {
    return Boolean(
        currentUserProfile?.is_master ||
        currentUserProfile?.is_adm ||
        currentUserProfile?.tipo_perfil === 'super_adm'
    );
}

function isClientPortalUser() {
    return currentUserProfile?.tipo_perfil === 'cliente';
}

function canManageAgenda() {
    const role = currentUserProfile?.tipo_perfil;
    return Boolean(
        currentUserProfile?.is_master ||
        currentUserProfile?.is_adm ||
        role === 'super_adm' ||
        role === 'terapeuta'
    );
}

function applyAgendaPermissionsForRole() {
    const isCliente = isClientPortalUser();
    const formAgenda = document.getElementById('form-cad-agenda');
    const batchBox = document.getElementById('ag-batch-box');
    const searchBox = document.getElementById('ag-cliente-search-box');
    const searchHint = document.getElementById('ag-patient-search-hint');
    const clientNotice = document.getElementById('ag-client-contact-notice');
    const searchInput = document.getElementById('ag-cliente-search');
    const sugBox = document.getElementById('ag-cliente-suggestions');
    const canManage = canManageAgenda();

    if (formAgenda) formAgenda.classList.toggle('hidden', !canManage);
    if (batchBox) batchBox.classList.toggle('hidden', !canManage);

    if (clientNotice) clientNotice.classList.toggle('hidden', !isCliente);
    if (searchBox) searchBox.classList.toggle('hidden', isCliente);
    if (searchHint) searchHint.classList.toggle('hidden', isCliente);
    if (isCliente) {
        if (searchInput) searchInput.value = '';
        if (sugBox) {
            sugBox.innerHTML = '';
            sugBox.classList.add('hidden');
        }
    }
}

function showFinanceiroFeedback(msg, isError = false) {
    const el = document.getElementById('fin-feedback');
    if (!el) return;
    el.textContent = msg;
    el.className = isError
        ? 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium'
        : 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
    el.classList.remove('hidden');
}

function isPaymentItemPaid(item) {
    const st = String(item?.status || '').toLowerCase();
    return st === 'pago' || st === 'paid' || st === 'received' || st === 'recebido';
}

// Gancho preparado para futura integração de geração de QR Code / código Pix copia-e-cola
function preparePixPaymentRoute(paymentId) {
    const item = (financeiroPaymentsCache || []).find((p) => String(p.id) === String(paymentId));
    if (!item) return;

    const pixContext = {
        paymentId: item.id,
        clientId: item.client_id,
        planId: item.plan_id || null,
        amount: Number(item.valor || 0),
        dueDate: item.data_vencimento || null,
        description: item.descricao || 'Cobrança de Plano',
        // Futura integração Pix: preencher qrCodePayload e pixCopiaECola via backend/gateway
        qrCodePayload: null,
        pixCopiaECola: null
    };

    window.__PENDING_PIX_CHARGE__ = pixContext;
    console.info('[PIX_ROUTE_READY]', pixContext);

    alert(
        `Cobrança em aberto (${formatCurrencyBRL(pixContext.amount)}) encaminhada para geração de QR Code / Código Pix.`
    );
}
function hasClientAvailableSessions(client) {
    if (!client) return false;
    const balances = typeof getClientAllBalances === 'function'
        ? getClientAllBalances(client)
        : {
            pilates: Number(client.sessoes_pilates || 0),
            homecare: Number(client.sessoes_homecare || 0),
            clinica: Number(client.sessoes_clinica || 0)
        };

    return (
        Number(balances.pilates || 0) > 0 ||
        Number(balances.homecare || 0) > 0 ||
        Number(balances.clinica || 0) > 0
    );
}

function hasClientScheduledAppointments(appointmentsList, clientId) {
    if (!Array.isArray(appointmentsList) || appointmentsList.length === 0) return false;

    const now = new Date();
    return appointmentsList.some((apt) => {
        if (clientId && apt.client_id && String(apt.client_id) !== String(clientId)) {
            return false;
        }
        const status = String(apt.status || '').toLowerCase();
        if (status === 'cancelado' || status === 'cancelled' || status === 'faltou' || status === 'concluido' || status === 'realizado') {
            return false;
        }
        const dtRaw = apt.data_hora || apt.data || apt.inicio;
        if (!dtRaw) return true;
        const dt = new Date(dtRaw);
        return Number.isNaN(dt.getTime()) ? true : dt >= new Date(now.getFullYear(), now.getMonth(), now.getDate());
    });
}

function resolveClientPlanDisplayState(client, appointmentsList = []) {
    const hasSessions = hasClientAvailableSessions(client);
    const hasAppointments = hasClientScheduledAppointments(appointmentsList, client?.id);

    if (!hasSessions && !hasAppointments) {
        return {
            hasActivePlan: false,
            label: 'Sem plano contratado',
            badge: 'Sem plano',
            showLastPlanFromDb: false
        };
    }

    const planName = client?.plans?.nome || (client?.plano_id ? 'Plano Vinculado' : 'Plano Ativo');
    return {
        hasActivePlan: true,
        label: planName,
        badge: hasSessions ? 'Plano Atual' : 'Agendamentos em curso',
        showLastPlanFromDb: true
    };
}

function renderClientPlanPortal(clientAppointments = []) {
    const currentEl = document.getElementById('fin-client-current-plan');
    const historyEl = document.getElementById('fin-client-plan-history');
    if (!currentEl || !historyEl) return;

    const client = financeiroClientProfileRecord;
    const planState = resolveClientPlanDisplayState(client, clientAppointments);
    const balances = getClientAllBalances(client);
    const currentModality = planState.showLastPlanFromDb && client?.plans?.modalidade
        ? getModalityLabel(client.plans.modalidade)
        : null;

    currentEl.innerHTML = `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
                <p class="font-bold text-oliveDark text-base">${planState.label}</p>
                <p class="text-xs text-inkMuted mt-0.5">
                    ${currentModality ? `Modalidade: ${currentModality} • ` : ''}
                    Saldos disponíveis — Pilates: <strong>${balances.pilates}</strong> • Homecare: <strong>${balances.homecare}</strong> • Clínico: <strong>${balances.clinica}</strong>
                </p>
            </div>
            <span class="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${planState.hasActivePlan ? 'bg-olive/15 text-oliveDark' : 'bg-blush/80 text-oliveDark'} self-start sm:self-center">
                ${planState.badge}
            </span>
        </div>
    `;
    if (!financeiroClientPlanHistory || financeiroClientPlanHistory.length === 0) {
        historyEl.innerHTML = '<p class="text-xs text-inkMuted">Nenhum histórico de planos registrado para a sua conta.</p>';
        return;
    }

    historyEl.innerHTML = financeiroClientPlanHistory.map((h) => {
        const dtLabel = h.data_vencimento
            ? new Date(h.data_vencimento + 'T00:00:00').toLocaleDateString('pt-BR')
            : (h.created_at ? new Date(h.created_at).toLocaleDateString('pt-BR') : '-');
        const pago = isPaymentItemPaid(h);
        return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-cardLight/80 border border-borderWarm">
                <div>
                    <p class="font-bold text-oliveDark">${h.plans?.nome || h.descricao || 'Plano'}</p>
                    <p class="text-xs text-inkMuted">${h.descricao || ''} • Referência/Venc.: ${dtLabel} • ${formatCurrencyBRL(h.valor)}</p>
                </div>
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${pago ? 'bg-olive/15 text-oliveDark' : 'bg-blush/80 text-oliveDark'} self-start sm:self-center">
                    ${pago ? 'Pago' : 'Não pago'}
                </span>
            </div>
        `;
    }).join('');
}

function updateFinanceiroSummary(payments) {
    const summaryGrid = document.getElementById('fin-summary-grid');
    if (isClientPortalUser()) {
        if (summaryGrid) summaryGrid.classList.add('hidden');
        return;
    }
    if (summaryGrid) summaryGrid.classList.remove('hidden');

    const list = payments || [];
    let aReceber = 0;
    let recebido = 0;
    let abertos = 0;

    list.forEach((item) => {
        const valor = Number(item.valor || 0);
        if (isPaymentItemPaid(item)) {
            recebido += valor;
        } else {
            aReceber += valor;
            abertos += 1;
        }
    });

    if (document.getElementById('fin-stat-areceber')) document.getElementById('fin-stat-areceber').textContent = formatCurrencyBRL(aReceber);
    if (document.getElementById('fin-stat-recebido')) document.getElementById('fin-stat-recebido').textContent = formatCurrencyBRL(recebido);
    if (document.getElementById('fin-stat-abertos')) document.getElementById('fin-stat-abertos').textContent = String(abertos);
}

function onFinanceiroListSearchInput() {
    if (isClientPortalUser()) {
        renderFinanceiroList();
        return;
    }

    const sugBox = document.getElementById('fin-list-suggestions');
    const rawQuery = (document.getElementById('fin-list-search')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);

    if (sugBox) {
        if (!rawQuery) {
            sugBox.innerHTML = '';
            sugBox.classList.add('hidden');
        } else {
            const matches = financeiroPatientsCache.filter((c) => {
                const nomeMatch = (c.nome || '').toLowerCase().includes(rawQuery);
                const cpfMatch = digitQuery.length >= 1 && onlyDigits(c.cpf).includes(digitQuery);
                return nomeMatch || cpfMatch;
            });

            sugBox.innerHTML = matches.length === 0
                ? '<div class="px-3.5 py-2.5 text-inkMuted">Nenhum paciente encontrado.</div>'
                : renderPatientSuggestionRows(matches, (c) => `selectFinanceiroListPatient('${c.id}')`);
            sugBox.classList.remove('hidden');
        }
    }

    renderFinanceiroList();
}

function selectFinanceiroListPatient(clientId) {
    const pat = financeiroPatientsCache.find((c) => c.id === clientId);
    const input = document.getElementById('fin-list-search');
    const sugBox = document.getElementById('fin-list-suggestions');
    if (input && pat) input.value = pat.nome;
    if (sugBox) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
    }
    renderFinanceiroList();
}

function renderFinanceiroList() {
    const listEl = document.getElementById('lista-financeiro');
    if (!listEl) return;

    const isCliente = isClientPortalUser();
    const statusFilter = isCliente
        ? 'pending_only'
        : (document.getElementById('fin-filter-status')?.value || 'pendente');
    const rawQuery = isCliente ? '' : (document.getElementById('fin-list-search')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);

    const filtered = financeiroPaymentsCache.filter((item) => {
        if (isCliente && financeiroClientProfileRecord?.id && String(item.client_id) !== String(financeiroClientProfileRecord.id)) {
            return false;
        }
        if (isCliente) {
            if (isPaymentItemPaid(item)) return false;
        } else if (statusFilter !== 'all' && item.status !== statusFilter) {
            return false;
        }
        if (!rawQuery) return true;

        const nome = (item.clients?.nome || '').toLowerCase();
        const desc = (item.descricao || '').toLowerCase();
        const cpf = onlyDigits(item.clients?.cpf);
        const nomeMatch = nome.includes(rawQuery) || desc.includes(rawQuery);
        const cpfMatch = digitQuery.length >= 1 && cpf.includes(digitQuery);
        return nomeMatch || cpfMatch;
    });

    if (filtered.length === 0) {
        listEl.innerHTML = isCliente
            ? '<div class="p-4 rounded-2xl bg-cardLight/85 border border-borderWarm text-xs sm:text-sm text-inkMuted">Não há pagamentos pendentes.</div>'
            : '<p class="text-xs text-inkMuted">Nenhum lançamento financeiro encontrado para o filtro selecionado.</p>';
        return;
    }

    const statusLabels = {
        pendente: 'Não pago',
        atrasado: 'Não pago',
        pago: 'Pago'
    };

    listEl.innerHTML = filtered.map((item) => {
        const isPago = isPaymentItemPaid(item);
        const venc = item.data_vencimento ? new Date(item.data_vencimento + 'T00:00:00').toLocaleDateString('pt-BR') : '-';
        const pag = item.data_pagamento ? new Date(item.data_pagamento + 'T00:00:00').toLocaleDateString('pt-BR') : null;
        const badgeTexto = isCliente
            ? 'Não pago'
            : (statusLabels[item.status] || item.status);

        return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-cardLight/85 border border-borderWarm">
                <div class="space-y-0.5">
                    <div class="flex flex-wrap items-center gap-2">
                        ${!isCliente ? `<p class="font-bold text-oliveDark">${item.clients?.nome || 'Paciente'}</p>` : `<p class="font-bold text-oliveDark">${item.descricao || 'Cobrança'}</p>`}
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${isPago ? 'bg-olive/15 text-oliveDark' : 'bg-blush/80 text-oliveDark'}">
                            ${badgeTexto}
                        </span>
                        <span class="text-xs font-bold text-olive">${formatCurrencyBRL(item.valor)}</span>
                    </div>
                    ${!isCliente ? `<p class="text-xs text-inkMain/90">${item.descricao}${item.plans?.nome ? ' • Plano: ' + item.plans.nome : ''}</p>` : (item.plans?.nome ? `<p class="text-xs text-inkMain/90">Plano: ${item.plans.nome}</p>` : '')}
                    <p class="text-xs text-inkMuted">
                        Vencimento: ${venc}${pag ? ' • Pago em: ' + pag : ''}${item.forma_pagamento ? ' • ' + item.forma_pagamento : ''}${!isCliente && item.comprovante_info ? ' • ' + item.comprovante_info : ''}
                    </p>
                </div>
                <div class="flex items-center gap-2 self-start sm:self-center">
                    ${isCliente ? (!isPago ? `
                        <button type="button" data-pix-payment-id="${item.id}" onclick="preparePixPaymentRoute('${item.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-oliveSageBtn hover:bg-oliveDark text-white text-xs font-semibold transition">
                            Gerar Pix / QR Code
                        </button>
                    ` : '') : `
                        ${!isPago ? `
                            <button type="button" onclick="markPaymentAsPaid('${item.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-oliveSageBtn hover:bg-oliveDark text-white text-xs font-semibold transition">
                                Marcar Pago
                            </button>
                        ` : ''}
                        <button type="button" onclick="deletePaymentItem('${item.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-blush/70 text-oliveDark text-xs font-semibold hover:bg-petal transition">
                            Excluir
                        </button>
                    `}
                </div>
            </div>
        `;
    }).join('');
}

async function loadFinanceiroData() {
    if (!supabaseClient || !currentUserProfile?.clinica_id) return;
    const cid = currentUserProfile.clinica_id;
    const isCliente = isClientPortalUser();

    const summaryGrid = document.getElementById('fin-summary-grid');
    const clientPortal = document.getElementById('fin-client-portal');
    const unifBox = document.getElementById('fin-plano-unificado-box');
    const listHeading = document.getElementById('fin-list-heading');
    const statusSelect = document.getElementById('fin-filter-status');
    const listSearchBox = document.getElementById('fin-list-search')?.parentElement;

    if (summaryGrid) summaryGrid.classList.toggle('hidden', isCliente);
    if (clientPortal) clientPortal.classList.toggle('hidden', !isCliente);
    if (unifBox) unifBox.classList.toggle('hidden', isCliente || !isAdminOrMaster());
    if (listHeading) {
        listHeading.textContent = isCliente ? 'Pagamentos Pendentes' : 'Lançamentos Financeiros';
    }
    if (statusSelect) statusSelect.classList.toggle('hidden', isCliente);
    if (listSearchBox) listSearchBox.classList.toggle('hidden', isCliente);

    if (!isCliente && statusSelect && !statusSelect.dataset.initializedForRole) {
        statusSelect.value = 'pendente';
        statusSelect.dataset.initializedForRole = 'true';
    }

    if (isCliente) {
        const { data: { session } } = await supabaseClient.auth.getSession();
        const { data: myClient } = await supabaseClient
            .from('clients')
            .select('*, plans(nome, modalidade)')
            .eq('clinica_id', cid)
            .eq('profile_id', session?.user?.id)
            .maybeSingle();

        financeiroClientProfileRecord = myClient || null;

        let paymentsQuery = supabaseClient
            .from('payments')
            .select('id, client_id, plan_id, descricao, valor, data_vencimento, data_pagamento, forma_pagamento, status, comprovante_info, created_at, plans(nome)')
            .eq('clinica_id', cid)
            .order('data_vencimento', { ascending: false });

        if (myClient?.id) {
            paymentsQuery = paymentsQuery.eq('client_id', myClient.id);
        }

        const { data: pagamentos, error: errPay } = await paymentsQuery;
        const listEl = document.getElementById('lista-financeiro');

        if (errPay) {
            if (listEl) listEl.innerHTML = `<p class="text-xs text-oliveDark">Erro ao carregar cobranças: ${errPay.message}</p>`;
            return;
        }

        financeiroPaymentsCache = pagamentos || [];
        financeiroClientPlanHistory = financeiroPaymentsCache.filter((p) => Boolean(p.plan_id) || /plano/i.test(String(p.descricao || '')));
        renderClientPlanPortal();
        updateFinanceiroSummary(financeiroPaymentsCache);
        renderFinanceiroList();
        return;
    }

    financeiroClientProfileRecord = null;
    financeiroClientPlanHistory = [];

    const [{ data: clientes }, { data: planos }, { data: terapeutas }, { data: pagamentos, error: errPay }] = await Promise.all([
        supabaseClient
            .from('clients')
            .select('*, plans(nome, modalidade)')
            .eq('clinica_id', cid)
            .order('nome'),
        supabaseClient
            .from('plans')
            .select('id, nome, valor, qtd_sessoes, modalidade, ativo')
            .eq('clinica_id', cid)
            .order('nome'),
        supabaseClient
            .from('therapists')
            .select('id, nome, ativo')
            .eq('clinica_id', cid)
            .order('nome'),
        supabaseClient
            .from('payments')
            .select('id, client_id, plan_id, descricao, valor, data_vencimento, data_pagamento, forma_pagamento, status, comprovante_info, created_at, clients(nome, cpf), plans(nome)')
            .eq('clinica_id', cid)
            .order('data_vencimento', { ascending: false })
    ]);

    financeiroPatientsCache = clientes || [];
    financeiroPlansCache = (planos || []).filter((p) => p.ativo !== false);

    const unifPlanSelect = document.getElementById('unif-plan-id');
    if (unifPlanSelect) {
        unifPlanSelect.innerHTML = '<option value="">Selecione um plano...</option>' +
            financeiroPlansCache.map((p) => `<option value="${p.id}">${p.nome} (${p.qtd_sessoes || 0} sessões • ${formatCurrencyBRL(p.valor)})</option>`).join('');
    }

    const unifTerSelect = document.getElementById('unif-terapeuta-id');
    if (unifTerSelect) {
        unifTerSelect.innerHTML = '<option value="">Selecionar...</option>' +
            (terapeutas || [])
                .filter((t) => t.ativo !== false)
                .map((t) => `<option value="${t.id}">${t.nome}</option>`).join('');
    }

    if (errPay) {
        const listEl = document.getElementById('lista-financeiro');
        if (listEl) listEl.innerHTML = `<p class="text-xs text-oliveDark">Erro ao carregar lançamentos: ${errPay.message}</p>`;
        return;
    }

    financeiroPaymentsCache = pagamentos || [];
    updateFinanceiroSummary(financeiroPaymentsCache);
    renderFinanceiroList();
}

function toggleUnifBatchFields() {
    const checked = document.getElementById('unif-agendar-lote')?.checked;
    const box = document.getElementById('unif-batch-fields');
    if (box) box.classList.toggle('hidden', !checked);
}

function showUnifFeedback(msg, isError = false) {
    const el = document.getElementById('unif-feedback');
    if (!el) return;
    el.textContent = msg;
    el.className = isError
        ? 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium whitespace-pre-line'
        : 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium whitespace-pre-line';
    el.classList.remove('hidden');
}

function filterUnifPatients() {
    const sugBox = document.getElementById('unif-cliente-suggestions');
    const hiddenId = document.getElementById('unif-client-id');
    if (!sugBox) return;

    if (hiddenId) hiddenId.value = '';
    renderStandardPatientSummaryCard('unif-patient-summary-card', null);

    const rawQuery = (document.getElementById('unif-cliente-search')?.value || '').trim().toLowerCase();
    const digitQuery = onlyDigits(rawQuery);

    if (!rawQuery) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
        return;
    }

    const activeOnly = financeiroPatientsCache.filter((c) => c.ativo !== false);
    const matches = activeOnly.filter((c) => {
        const nomeMatch = (c.nome || '').toLowerCase().includes(rawQuery);
        const cpfMatch = digitQuery.length >= 1 && onlyDigits(c.cpf).includes(digitQuery);
        return nomeMatch || cpfMatch;
    });

    if (matches.length === 0) {
        sugBox.innerHTML = '<div class="px-3.5 py-2.5 text-inkMuted">Nenhum paciente ativo encontrado.</div>';
        sugBox.classList.remove('hidden');
        return;
    }

    sugBox.innerHTML = renderPatientSuggestionRows(matches, (c) => `selectUnifPatient('${c.id}')`);
    sugBox.classList.remove('hidden');
}

function selectUnifPatient(clientId) {
    const pat = financeiroPatientsCache.find((c) => c.id === clientId);
    const searchInput = document.getElementById('unif-cliente-search');
    const hiddenId = document.getElementById('unif-client-id');
    const sugBox = document.getElementById('unif-cliente-suggestions');
    const planSelect = document.getElementById('unif-plan-id');

    if (hiddenId) hiddenId.value = clientId;
    if (searchInput && pat) searchInput.value = pat.nome;
    if (sugBox) {
        sugBox.innerHTML = '';
        sugBox.classList.add('hidden');
    }

    if (pat) {
        renderStandardPatientSummaryCard('unif-patient-summary-card', pat, {
            extraNote: 'As novas sessões do plano serão somadas ao saldo disponível da modalidade escolhida.'
        });
    }

    if (planSelect && pat?.plano_id) {
        planSelect.value = pat.plano_id;
        onUnifPlanChange();
    }
}

function onUnifPlanChange() {
    const planId = document.getElementById('unif-plan-id')?.value;
    const plan = financeiroPlansCache.find((p) => p.id === planId);
    if (!plan) return;

    const sessInput = document.getElementById('unif-qtd-sessoes');
    const valInput = document.getElementById('unif-valor');
    const modSelect = document.getElementById('unif-modalidade');

    if (sessInput && plan.qtd_sessoes != null) sessInput.value = Number(plan.qtd_sessoes);
    if (valInput && plan.valor != null) valInput.value = Number(plan.valor).toFixed(2);
    if (modSelect && plan.modalidade) {
        modSelect.value = normalizeModality(plan.modalidade);
    }
}

function isIncompatibleModality(existingMod, targetMod) {
    const a = normalizeModality(existingMod);
    const b = normalizeModality(targetMod);
    return (a === 'homecare' && b !== 'homecare') || (b === 'homecare' && a !== 'homecare');
}

function buildRecurringSlots(startDateStr, timeStr, weekdays, maxOccurrences, maxWeeks = 24) {
    const slots = [];
    if (!startDateStr || !timeStr || weekdays.length === 0 || maxOccurrences <= 0) return slots;

    const [year, month, day] = startDateStr.split('-').map(Number);
    const [hour, minute] = timeStr.split(':').map(Number);

    const cursor = new Date(year, month - 1, day, hour, minute, 0);
    const limitDate = new Date(year, month - 1, day + maxWeeks * 7, hour, minute, 0);

    while (cursor <= limitDate && slots.length < maxOccurrences * 2) {
        if (weekdays.includes(cursor.getDay())) {
            slots.push(new Date(cursor.getTime()));
        }
        cursor.setDate(cursor.getDate() + 1);
    }

    return slots;
}

async function handleApplyPlanAndSchedule(event) {
    event.preventDefault();

    try {
        if (!supabaseClient || !currentUserProfile?.clinica_id) {
            showUnifFeedback('Sessão ou clínica não identificada. Faça login novamente.', true);
            return;
        }

        if (!isAdminOrMaster()) {
            showUnifFeedback('Apenas usuários ADM ou Master podem atribuir ou renovar planos.', true);
            return;
        }

        const cid = currentUserProfile.clinica_id;
        const clientId = document.getElementById('unif-client-id')?.value;
        const planId = document.getElementById('unif-plan-id')?.value;
        const qtdAdicionar = Number(document.getElementById('unif-qtd-sessoes')?.value || 0);
        const valorRaw = (document.getElementById('unif-valor')?.value || '').replace(',', '.');
        const valor = Number(valorRaw);
        const vencimento = document.getElementById('unif-vencimento')?.value || null;
        const formaPag = document.getElementById('unif-forma-pagamento')?.value || null;
        const statusPag = document.getElementById('unif-status-pagamento')?.value || 'pendente';

        if (!clientId) {
            showUnifFeedback('Selecione um paciente ativo na lista de sugestões antes de aplicar o plano.', true);
            return;
        }
        if (!planId || qtdAdicionar <= 0) {
            showUnifFeedback('Selecione um plano e informe uma quantidade de sessões válida.', true);
            return;
        }
        if (valorRaw === '' || Number.isNaN(valor) || valor < 0) {
            showUnifFeedback('Informe um valor de cobrança válido.', true);
            return;
        }
        if (!vencimento) {
            showUnifFeedback('Informe a data de vencimento da cobrança.', true);
            return;
        }

        const patient = financeiroPatientsCache.find((c) => c.id === clientId);
        const plan = financeiroPlansCache.find((p) => p.id === planId);
        const targetMod = normalizeModality(document.getElementById('unif-modalidade')?.value || plan?.modalidade || 'pilates');

        const saldoAtualMod = getClientModalityBalance(patient, targetMod);
        const novoSaldoModSessoes = saldoAtualMod + qtdAdicionar;
        const hojeIso = new Date().toISOString().slice(0, 10);

        const { error: errClient } = await supabaseClient
            .from('clients')
            .update({
                plano_id: planId,
                [`sessoes_${targetMod}`]: novoSaldoModSessoes
            })
            .eq('id', clientId)
            .eq('clinica_id', cid);

        if (errClient) {
            console.error('Erro ao atualizar saldo do cliente:', errClient);
            showUnifFeedback('Erro ao atualizar saldo de sessões do paciente: ' + errClient.message, true);
            return;
        }

        if (patient) {
            patient.plano_id = planId;
            patient[`sessoes_${targetMod}`] = novoSaldoModSessoes;
            if (plan?.nome) {
                patient.plans = { ...(patient.plans || {}), nome: plan.nome, modalidade: targetMod };
            }
            renderStandardPatientSummaryCard('unif-patient-summary-card', patient, {
                activeModality: targetMod,
                extraNote: `Saldo de ${getModalityLabel(targetMod)} atualizado para ${novoSaldoModSessoes} sessão(ões).`
            });
        }

        await recordPlanContractInEvolution({
            clientId,
            planName: plan?.nome || '',
            qtdSessoes: qtdAdicionar,
            modalidade: targetMod,
            vencimentoStr: vencimento
        });

        const paymentPayload = {
            clinica_id: cid,
            client_id: clientId,
            plan_id: planId,
            descricao: `Plano ${plan?.nome || ''} (${qtdAdicionar} sessões - ${getModalityLabel(targetMod)})`,
            valor,
            data_vencimento: vencimento,
            data_pagamento: statusPag === 'pago' ? hojeIso : null,
            forma_pagamento: formaPag,
            status: statusPag,
            comprovante_info: 'Gerado via atribuição/renovação de plano'
        };

        const { data: insertedPay, error: errPay } = await supabaseClient
            .from('payments')
            .insert(paymentPayload)
            .select('id, client_id, plan_id, descricao, valor, data_vencimento, data_pagamento, forma_pagamento, status, comprovante_info, created_at')
            .single();

        if (errPay) {
            console.error('Erro ao inserir cobrança em payments:', errPay, paymentPayload);
            await loadFinanceiroData();
            showUnifFeedback(`Sessões somadas (${novoSaldoModSessoes} em ${getModalityLabel(targetMod)}), mas falhou ao criar cobrança: ${errPay.message}`, true);
            return;
        }

        const novoItemTela = {
            ...(insertedPay || paymentPayload),
            id: insertedPay?.id || `temp-${Date.now()}`,
            clients: { nome: patient?.nome || 'Paciente', cpf: patient?.cpf || '' },
            plans: { nome: plan?.nome || '' }
        };
        financeiroPaymentsCache = [novoItemTela, ...(financeiroPaymentsCache || [])];
        updateFinanceiroSummary(financeiroPaymentsCache);
        renderFinanceiroList();

        let resumoLote = '\nCobrança registrada e início de validade anotado no prontuário.';
        const agendarLote = document.getElementById('unif-agendar-lote')?.checked;

        if (agendarLote) {
            const therapistId = document.getElementById('unif-terapeuta-id')?.value || null;
            const dataInicio = document.getElementById('unif-data-inicio')?.value;
            const hora = document.getElementById('unif-hora')?.value;
            const maxCapacity = Math.max(1, Number(document.getElementById('unif-max-capacidade')?.value || 3));
            const diasSelecionados = Array.from(document.querySelectorAll('input[name="unif-dias"]:checked'))
                .map((el) => Number(el.value));

            if (!therapistId || !dataInicio || !hora || diasSelecionados.length === 0) {
                resumoLote += '\nAgendamento em lote não executado: preencha fisioterapeuta, data inicial, horário e ao menos um dia da semana.';
            } else {
                const batchResult = await scheduleBatchForClient({
                    clientId,
                    therapistId,
                    modalidade: targetMod,
                    startDateStr: dataInicio,
                    timeStr: hora,
                    weekdays: diasSelecionados,
                    maxSessions: qtdAdicionar,
                    maxCapacity,
                    observacoes: `Pacote plano ${plan?.nome || ''}`
                });
                if (!batchResult.ok) {
                    console.error('Falha no agendamento em lote:', batchResult);
                }
                resumoLote += `\n${batchResult.message}`;
            }
        }

        showUnifFeedback(`Plano aplicado! Saldo de ${getModalityLabel(targetMod)}: ${novoSaldoModSessoes} sessão(ões).${resumoLote}`);
        document.getElementById('form-plano-unificado')?.reset();
        const unifClientIdEl = document.getElementById('unif-client-id');
        if (unifClientIdEl) unifClientIdEl.value = '';
        renderStandardPatientSummaryCard('unif-patient-summary-card', null);
        toggleUnifBatchFields();
        await loadFinanceiroData();
    } catch (err) {
        console.error('Erro inesperado em handleApplyPlanAndSchedule:', err);
        showUnifFeedback('Erro inesperado ao processar: ' + (err?.message || String(err)), true);
    }
}

async function markPaymentAsPaid(paymentId) {
    if (!supabaseClient || !paymentId) return;
    const hojeIso = new Date().toISOString().slice(0, 10);

    const { error } = await supabaseClient
        .from('payments')
        .update({ status: 'pago', data_pagamento: hojeIso })
        .eq('id', paymentId);

    if (error) {
        alert('Erro ao atualizar pagamento: ' + error.message);
        return;
    }

    await loadFinanceiroData();
}

async function deletePaymentItem(paymentId) {
    if (!supabaseClient || !paymentId) return;
    const { error } = await supabaseClient.from('payments').delete().eq('id', paymentId);
    if (error) {
        alert('Erro ao excluir lançamento: ' + error.message);
        return;
    }
    await loadFinanceiroData();
}

function resetSystemViewsState() {
    if (typeof cancelCadastroEdit === 'function') {
        cancelCadastroEdit('client');
        cancelCadastroEdit('therapist');
    }
    document.getElementById('form-cad-plano')?.reset();
    document.getElementById('cli-feedback')?.classList.add('hidden');
    document.getElementById('ter-feedback')?.classList.add('hidden');
    document.getElementById('pla-feedback')?.classList.add('hidden');

    const agToggleLote =
        document.getElementById('ag-lote-toggle') ||
        document.getElementById('ag-toggle-lote');
    if (agToggleLote) agToggleLote.checked = false;
    document.getElementById('ag-batch-fields')?.classList.add('hidden');

    const cliSearch = document.getElementById('cli-search-input');
    if (cliSearch) cliSearch.value = '';
    const cliSug = document.getElementById('cli-search-suggestions');
    if (cliSug) {
        cliSug.innerHTML = '';
        cliSug.classList.add('hidden');
    }
    const terSearch = document.getElementById('ter-search-input');
    if (terSearch) terSearch.value = '';

    activeClienteSummaryFilter = null;
    activeTerapeutaSummaryFilter = null;
    highlightSummaryCard('cli', ['all', 'ativo_com_plano', 'ativo_sem_plano', 'inativo'], null);
    highlightSummaryCard('ter', ['all', 'ativo', 'inativo'], null);

    document.getElementById('form-cad-agenda')?.reset();
    const agCliId = document.getElementById('ag-cliente-id');
    if (agCliId) agCliId.value = '';
    if (agToggleLote) agToggleLote.checked = false;
    document.getElementById('ag-batch-fields')?.classList.add('hidden');
    document.getElementById('ag-feedback')?.classList.add('hidden');
    document.getElementById('ag-lote-feedback')?.classList.add('hidden');
    renderStandardPatientSummaryCard('ag-patient-summary-card', null);
    const agSearch = document.getElementById('ag-cliente-search');
    if (agSearch) agSearch.value = '';
    const agSug = document.getElementById('ag-cliente-suggestions');
    if (agSug) {
        agSug.innerHTML = '';
        agSug.classList.add('hidden');
    }
    pendingAgendaClientId = null;

    document.getElementById('form-cad-evolucao')?.reset();
    document.getElementById('evo-feedback')?.classList.add('hidden');
    const evoSearch = document.getElementById('evo-patient-search');
    if (evoSearch) evoSearch.value = '';
    const evoSug = document.getElementById('evo-patient-suggestions');
    if (evoSug) {
        evoSug.innerHTML = '';
        evoSug.classList.add('hidden');
    }
    renderStandardPatientSummaryCard('evo-selected-patient-card', null);
    currentEvolutionClientId = null;

    const listaEvo = document.getElementById('lista-evolucoes');
    if (listaEvo) {
        listaEvo.innerHTML = 'Selecione ou busque um paciente acima para visualizar o histórico.';
    }

    document.getElementById('fin-feedback')?.classList.add('hidden');
    const finListSearch = document.getElementById('fin-list-search');
    if (finListSearch) finListSearch.value = '';
    const finListSug = document.getElementById('fin-list-suggestions');
    if (finListSug) {
        finListSug.innerHTML = '';
        finListSug.classList.add('hidden');
    }
    const finFilterStatus = document.getElementById('fin-filter-status');
    if (finFilterStatus) {
        delete finFilterStatus.dataset.initializedForRole;
        finFilterStatus.value = isClientPortalUser() ? 'all' : 'pendente';
    }

    document.getElementById('form-plano-unificado')?.reset();
    document.getElementById('unif-feedback')?.classList.add('hidden');
    const unifClientId = document.getElementById('unif-client-id');
    if (unifClientId) unifClientId.value = '';
    const unifSearch = document.getElementById('unif-cliente-search');
    if (unifSearch) unifSearch.value = '';
    const unifSug = document.getElementById('unif-cliente-suggestions');
    if (unifSug) {
        unifSug.innerHTML = '';
        unifSug.classList.add('hidden');
    }
    renderStandardPatientSummaryCard('unif-patient-summary-card', null);
    document.getElementById('unif-batch-fields')?.classList.add('hidden');
    document.getElementById('new-post-form')?.reset();
    document.getElementById('post-feedback')?.classList.add('hidden');
}
/* ==========================================================================
   12. MÓDULO CLINICAS (GESTÃO DE SAAS), ACESSOS E REDEFINIÇÃO DE SENHA
   ========================================================================== */

let clinicasSaasCache = [];

function slugifyClinica(text) {
    return String(text || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function showClinicaSaasFeedback(msg, isError = false) {
    const el = document.getElementById('cli-saas-feedback');
    if (!el) return;
    el.textContent = msg;
    el.className = isError
        ? 'p-3 rounded-xl bg-blush/80 border border-petal text-oliveDark text-xs font-medium'
        : 'p-3 rounded-xl bg-olive/15 border border-olive/30 text-oliveDark text-xs font-medium';
    el.classList.remove('hidden');
}

/* Provisiona acesso (ADM da clínica, Terapeuta ou Cliente) */
async function provisionSystemUserAccess({
    email,
    nome = null,
    tipoPerfil = 'cliente',
    isAdm = false,
    clinicaId = null,
    initialPassword = null
}) {
    if (!supabaseClient || !email) {
        return { ok: false, mode: 'none' };
    }

    const cleanEmail = String(email).trim().toLowerCase();

    // 1. Tenta Edge Function (cria/atualiza usuário no Auth com senha inicial e vincula profile)
    try {
        const { data, error } = await supabaseClient.functions.invoke('provision-user-access', {
            body: {
                email: cleanEmail,
                nome: nome || null,
                tipo_perfil: tipoPerfil,
                is_adm: Boolean(isAdm),
                clinica_id: clinicaId || null,
                password: initialPassword || null
            }
        });

        if (!error && !data?.error) {
            return {
                ok: true,
                mode: initialPassword ? 'password_set' : 'invited'
            };
        }
    } catch (_) {
        // Fallback caso a Edge Function ainda não exista no projeto
    }

    // 2. Fallback direto pelo Auth/Profiles: atualiza perfil se já existir e envia e-mail de acesso/redefinição
    const profileUpdate = {
        tipo_perfil: tipoPerfil,
        is_adm: Boolean(isAdm)
    };
    if (clinicaId) {
        profileUpdate.clinica_id = clinicaId;
    }

    await supabaseClient
        .from('profiles')
        .update(profileUpdate)
        .eq('email', cleanEmail);

    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { error: resetError } = await supabaseClient.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo
    });

    if (resetError) {
        return {
            ok: false,
            mode: 'error',
            message: resetError.message
        };
    }

    return {
        ok: true,
        mode: 'recovery_email'
    };
}

/* Helper para usar no cadastro de Terapeutas e Clientes */
async function sendUserAccessEmail({ email, nome = null, tipoPerfil = 'cliente', isAdm = false, clinicaId = null }) {
    const targetClinicaId = clinicaId || currentUserProfile?.clinica_id || null;
    const res = await provisionSystemUserAccess({
        email,
        nome,
        tipoPerfil,
        isAdm,
        clinicaId: targetClinicaId,
        initialPassword: null
    });

    if (!res.ok) return '';
    return ` E-mail de acesso enviado para ${String(email).trim().toLowerCase()}.`;
}

function editClinicaSaas(clinicaId) {
    const clinica = (clinicasSaasCache || []).find((c) => String(c.id) === String(clinicaId));
    if (!clinica) {
        showClinicaSaasFeedback('Não foi possível localizar os dados dessa clínica para edição.', true);
        return;
    }
    openClinicaForm(clinica);
}

function openClinicaForm(clinica = null) {
    const form = document.getElementById('form-cad-clinica');
    const titleEl = document.getElementById('cli-saas-form-title');
    const sendLinkBtn = document.getElementById('cli-saas-send-link-btn');
    if (!form) return;

    const validPlanos = ['autonomo', 'clinica', 'expansao'];

    document.getElementById('cli-saas-feedback')?.classList.add('hidden');
    form.classList.remove('hidden');

    if (clinica) {
        if (titleEl) titleEl.textContent = `Editando Clínica: ${clinica.nome}`;
        document.getElementById('cli-saas-id').value = clinica.id;
        document.getElementById('cli-saas-nome').value = clinica.nome || '';
        document.getElementById('cli-saas-cnpj').value = clinica.cnpj || '';
        document.getElementById('cli-saas-slug').value = clinica.slug || '';
        document.getElementById('cli-saas-endereco').value = clinica.endereco || '';
        document.getElementById('cli-saas-proprietario').value = clinica.nome_proprietario || '';
        document.getElementById('cli-saas-telefone').value = clinica.telefone || '';
        document.getElementById('cli-saas-plano').value = validPlanos.includes(clinica.plano_saas)
            ? clinica.plano_saas
            : 'autonomo';
        document.getElementById('cli-saas-status').value = clinica.status_assinatura || 'ativa';
        document.getElementById('cli-saas-logo').value = clinica.logo_url || '';
        document.getElementById('cli-saas-adm-email').value = clinica.email_adm || '';
        sendLinkBtn?.classList.remove('hidden');
    } else {
        if (titleEl) titleEl.textContent = 'Cadastrar Nova Clínica';
        form.reset();
        document.getElementById('cli-saas-id').value = '';
        document.getElementById('cli-saas-plano').value = 'autonomo';
        document.getElementById('cli-saas-status').value = 'ativa';
        sendLinkBtn?.classList.add('hidden');
    }
}

function closeClinicaForm() {
    const form = document.getElementById('form-cad-clinica');
    const titleEl = document.getElementById('cli-saas-form-title');
    const sendLinkBtn = document.getElementById('cli-saas-send-link-btn');
    if (form) {
        form.reset();
        form.classList.add('hidden');
    }
    const idInput = document.getElementById('cli-saas-id');
    if (idInput) idInput.value = '';
    if (titleEl) titleEl.textContent = 'Cadastrar Nova Clínica';
    sendLinkBtn?.classList.add('hidden');
    document.getElementById('cli-saas-feedback')?.classList.add('hidden');
}

async function toggleClinicaAssinatura(id, currentStatus) {
    if (!supabaseClient || !id) return;
    const nextStatus = currentStatus === 'ativa' ? 'suspensa' : 'ativa';
    const { error } = await supabaseClient
        .from('clinicas')
        .update({ status_assinatura: nextStatus })
        .eq('id', id);

    if (error) {
        alert('Erro ao atualizar assinatura: ' + error.message);
        return;
    }
    await loadClinicasView();
}
async function loadClinicasView() {
    closeClinicaForm();

    const listEl = document.getElementById('lista-clinicas');
    if (!listEl || !supabaseClient) return;

    const { data, error } = await supabaseClient
        .from('clinicas')
        .select('id, nome, cnpj, endereco, nome_proprietario, telefone, slug, logo_url, plano_saas, status_assinatura, email_adm, created_at')
        .order('nome', { ascending: true });

    if (error) {
        listEl.innerHTML = `<p class="text-xs text-oliveDark">Erro ao carregar clínicas: ${error.message}</p>`;
        return;
    }

    clinicasSaasCache = data || [];
    if (clinicasSaasCache.length === 0) {
        listEl.innerHTML = '<p class="text-xs text-inkMuted">Nenhuma clínica cadastrada.</p>';
        return;
    }

    listEl.innerHTML = clinicasSaasCache.map((c) => {
        const isAtiva = c.status_assinatura === 'ativa';
        return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-cardLight/85 border border-borderWarm">
                <div class="space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                        <p class="font-bold text-oliveDark">${c.nome}</p>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${isAtiva ? 'bg-olive/15 text-oliveDark' : 'bg-blush/80 text-oliveDark'}">
                            ${c.status_assinatura || 'ativa'}
                        </span>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-paper border border-borderWarm text-oliveDark">
                            Modelo: ${c.plano_saas || 'autonomo'}
                        </span>
                    </div>
                    <p class="text-xs text-inkMuted">
                        Slug: <span class="font-mono">${c.slug || '-'}</span>
                        ${c.cnpj ? ` • CNPJ: ${c.cnpj}` : ''}
                        ${c.nome_proprietario ? ` • Proprietário: ${c.nome_proprietario}` : ''}
                        ${c.telefone ? ` • Tel: ${c.telefone}` : ''}
                        ${c.email_adm ? ` • ADM: ${c.email_adm}` : ''}
                    </p>
                    ${c.endereco ? `<p class="text-xs text-inkMuted">Endereço: ${c.endereco}</p>` : ''}
                </div>
                <div class="flex flex-wrap items-center gap-2 self-start sm:self-center">
                    ${c.email_adm ? `
                        <button type="button" onclick="sendClinicaAdmPasswordLinkById('${c.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-olive/15 hover:bg-olive/25 text-oliveDark text-xs font-semibold transition">
                            <i class="fa-solid fa-envelope mr-1"></i> Enviar link de senha
                        </button>
                    ` : ''}
                    <button type="button" onclick="editClinicaSaas('${c.id}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-paper hover:bg-blush/70 text-oliveDark border border-borderWarm text-xs font-semibold transition">
                        Editar
                    </button>
                    <button type="button" onclick="toggleClinicaAssinatura('${c.id}', '${c.status_assinatura || 'ativa'}')" class="cursor-pointer px-3 py-1.5 rounded-xl bg-blush/70 hover:bg-petal text-oliveDark text-xs font-semibold transition">
                        ${isAtiva ? 'Suspender' : 'Ativar'}
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

async function handleSaveClinica(event) {
    event.preventDefault();
    if (!supabaseClient) return;

    const validPlanos = ['autonomo', 'clinica', 'expansao'];

    const id = document.getElementById('cli-saas-id')?.value;
    const nome = document.getElementById('cli-saas-nome')?.value.trim();
    const cnpj = document.getElementById('cli-saas-cnpj')?.value.trim() || null;
    const rawSlug = document.getElementById('cli-saas-slug')?.value.trim();
    const slug = slugifyClinica(rawSlug || nome);
    const endereco = document.getElementById('cli-saas-endereco')?.value.trim() || null;
    const nomeProprietario = document.getElementById('cli-saas-proprietario')?.value.trim() || null;
    const telefone = document.getElementById('cli-saas-telefone')?.value.trim() || null;
    const planoRaw = (document.getElementById('cli-saas-plano')?.value || '').trim();
    const planoSaas = validPlanos.includes(planoRaw) ? planoRaw : 'autonomo';
    const statusAssinatura = document.getElementById('cli-saas-status')?.value || 'ativa';
    const logoUrl = document.getElementById('cli-saas-logo')?.value.trim() || null;
    const admEmail = document.getElementById('cli-saas-adm-email')?.value.trim().toLowerCase() || '';

    if (!nome || !slug) {
        showClinicaSaasFeedback('Informe o nome e o slug da clínica.', true);
        return;
    }

    const payload = {
        nome,
        cnpj,
        slug,
        endereco,
        nome_proprietario: nomeProprietario,
        telefone,
        plano_saas: planoSaas,
        status_assinatura: statusAssinatura,
        logo_url: logoUrl
    };
    if (admEmail) {
        payload.email_adm = admEmail;
    }

    const { data: savedClinica, error } = id
        ? await supabaseClient.from('clinicas').update(payload).eq('id', id).select('id').single()
        : await supabaseClient.from('clinicas').insert(payload).select('id').single();

    if (error) {
        showClinicaSaasFeedback('Erro ao salvar clínica: ' + error.message, true);
        return;
    }

    // Vincula perfil existente sem disparar e-mail automaticamente
    if (admEmail && savedClinica?.id) {
        await supabaseClient
            .from('profiles')
            .update({
                nome: nomeProprietario || `ADM ${nome}`,
                tipo_perfil: 'terapeuta',
                is_adm: true,
                clinica_id: savedClinica.id
            })
            .ilike('email', admEmail);
    }

    const msgSalvo = id
        ? 'Dados da clínica atualizados com sucesso!'
        : 'Clínica cadastrada com sucesso! Clique em "Enviar link de senha" quando desejar liberar o acesso do ADM.';

    await loadClinicasView();
    showClinicaSaasFeedback(msgSalvo);
}

async function handleSendClinicaAdmPasswordLink() {
    const email = (document.getElementById('cli-saas-adm-email')?.value || '').trim().toLowerCase();
    const nome = (document.getElementById('cli-saas-nome')?.value || '').trim();
    const nomeProprietario = (document.getElementById('cli-saas-proprietario')?.value || '').trim();
    const clinicaId = document.getElementById('cli-saas-id')?.value || null;

    if (!email) {
        showClinicaSaasFeedback('Informe o e-mail do ADM da clínica antes de enviar o link.', true);
        return;
    }

    await dispatchClinicaAdmPasswordLink({
        email,
        nome: nomeProprietario || (nome ? `ADM ${nome}` : 'ADM Clínica'),
        clinicaId
    });
}
async function sendClinicaAdmPasswordLinkById(clinicaId) {
    const clinica = (clinicasSaasCache || []).find((c) => c.id === clinicaId);
    if (!clinica?.email_adm) {
        showClinicaSaasFeedback('Esta clínica ainda não possui um e-mail de ADM cadastrado.', true);
        return;
    }

    await dispatchClinicaAdmPasswordLink({
        email: clinica.email_adm.trim().toLowerCase(),
        nome: clinica.nome_proprietario || `ADM ${clinica.nome}`,
        clinicaId: clinica.id
    });
}

async function dispatchClinicaAdmPasswordLink({ email, nome, clinicaId }) {
    if (!supabaseClient || !email) return;

    const btn = document.getElementById('cli-saas-send-link-btn');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i> Enviando...';
    }

    const resAcesso = await provisionSystemUserAccess({
        email,
        nome,
        tipoPerfil: 'terapeuta',
        isAdm: true,
        clinicaId,
        initialPassword: null
    });

    if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-envelope-circle-check mr-1"></i> Enviar link de senha';
    }

    if (resAcesso?.ok) {
        showClinicaSaasFeedback(`Link de definição/redefinição de senha enviado para ${email}.`);
    } else {
        showClinicaSaasFeedback(
            resAcesso?.message || 'Não foi possível enviar o link. Verifique se o usuário já existe no Auth ou tente novamente mais tarde.',
            true
        );
    }
}
