/**
 * CONSELHO — Formulários de confirmação de presença (dia 16 e dia 17)
 *
 * COMO USAR (leva 2 minutos):
 * 1. Acesse https://script.google.com e clique em "Novo projeto".
 * 2. Apague o conteúdo e cole TODO este arquivo.
 * 3. Ajuste as configurações logo abaixo (nome do evento, mês, horário, local).
 * 4. Clique em "Executar" (função criarFormularios) e autorize o acesso.
 * 5. Abra "Execução > Registro" (ou Ctrl+Enter): aparecem os links dos
 *    2 formulários e da planilha de respostas.
 */

// ===================== CONFIGURAÇÕES =====================
const EVENTO = 'Conselho';                 // nome do conselho/evento
const MES_ANO = 'dezembro de 2026';        // mês e ano dos encontros
const HORARIO = '';                        // ex.: '19h' (opcional)
const LOCAL = '';                          // ex.: 'São Paulo – SP' (opcional)
const DIAS = [16, 17];
// =========================================================

const FAIXAS_FATURAMENTO = [
  'Até R$ 1 milhão',
  'De R$ 1 milhão a R$ 5 milhões',
  'De R$ 5 milhões a R$ 10 milhões',
  'De R$ 10 milhões a R$ 30 milhões',
  'De R$ 30 milhões a R$ 50 milhões',
  'De R$ 50 milhões a R$ 100 milhões',
  'Acima de R$ 100 milhões',
];

function criarFormularios() {
  const planilha = SpreadsheetApp.create(`${EVENTO} — Confirmações de presença`);
  const links = [];

  DIAS.forEach((dia) => {
    const form = FormApp.create(`${EVENTO} — Confirmação de presença | Dia ${dia}`);
    const detalhes = [`Dia ${dia} de ${MES_ANO}`, HORARIO, LOCAL].filter(Boolean).join(' · ');

    form
      .setDescription(
        `Confirme sua presença no ${EVENTO}.\n${detalhes}\n\n` +
        'Preencha os dados abaixo. As informações são confidenciais e usadas ' +
        'apenas para credenciamento e organização do encontro.'
      )
      .setCollectEmail(false)
      .setAllowResponseEdits(true)
      .setProgressBar(false)
      .setConfirmationMessage(
        `Presença confirmada para o dia ${dia} de ${MES_ANO}. Obrigado! ` +
        'Em breve você receberá mais informações pelo WhatsApp.'
      );

    form.addTextItem().setTitle('Nome completo').setRequired(true);

    form.addTextItem()
      .setTitle('CPF')
      .setHelpText('Somente números ou no formato 000.000.000-00')
      .setRequired(true)
      .setValidation(
        FormApp.createTextValidation()
          .requireTextMatchesPattern('^\\d{3}\\.?\\d{3}\\.?\\d{3}-?\\d{2}$')
          .setHelpText('Informe um CPF válido com 11 dígitos.')
          .build()
      );

    form.addTextItem().setTitle('Empresa').setRequired(true);

    form.addTextItem()
      .setTitle('E-mail')
      .setRequired(true)
      .setValidation(
        FormApp.createTextValidation()
          .requireTextIsEmail()
          .setHelpText('Informe um e-mail válido.')
          .build()
      );

    form.addTextItem()
      .setTitle('WhatsApp')
      .setHelpText('Com DDD. Ex.: (11) 98765-4321')
      .setRequired(true)
      .setValidation(
        FormApp.createTextValidation()
          .requireTextMatchesPattern('^\\+?[\\d\\s().-]{10,20}$')
          .setHelpText('Informe o número com DDD.')
          .build()
      );

    form.addTextItem()
      .setTitle('Cidade onde mora')
      .setHelpText('Cidade – UF')
      .setRequired(true);

    form.addListItem()
      .setTitle('Faturamento anual da empresa')
      .setChoiceValues(FAIXAS_FATURAMENTO)
      .setRequired(true);

    form.addDateItem()
      .setTitle('Data de nascimento')
      .setIncludesYear(true)
      .setRequired(true);

    form.addTextItem()
      .setTitle('Convidado por')
      .setHelpText('Nome de quem fez o seu convite')
      .setRequired(true);

    form.addCheckboxItem()
      .setTitle('Consentimento (LGPD)')
      .setChoiceValues([
        'Autorizo o uso dos meus dados para credenciamento e comunicação sobre o ' + EVENTO + '.',
      ])
      .setRequired(true);

    // Cada formulário grava numa aba própria da mesma planilha
    form.setDestination(FormApp.DestinationType.SPREADSHEET, planilha.getId());

    links.push({ dia, id: form.getId(), editar: form.getEditUrl(), responder: form.getPublishedUrl() });
  });

  // Renomeia as abas de respostas para "Dia 16" / "Dia 17"
  SpreadsheetApp.flush();
  Utilities.sleep(2000);
  const abas = planilha.getSheets();
  abas.forEach((aba) => {
    const url = aba.getFormUrl();
    if (!url) return;
    const id = FormApp.openByUrl(url).getId();
    const item = links.find((l) => l.id === id);
    if (item) aba.setName(`Dia ${item.dia}`);
  });
  const vazia = planilha.getSheetByName('Página1') || planilha.getSheetByName('Sheet1');
  if (vazia && planilha.getSheets().length > 1) planilha.deleteSheet(vazia);

  Logger.log('================ FORMULÁRIOS CRIADOS ================');
  links.forEach((l) => {
    Logger.log(`DIA ${l.dia}`);
    Logger.log(`  Link para enviar aos convidados: ${l.responder}`);
    Logger.log(`  Link para editar:               ${l.editar}`);
  });
  Logger.log(`Planilha com todas as respostas: ${planilha.getUrl()}`);
}
