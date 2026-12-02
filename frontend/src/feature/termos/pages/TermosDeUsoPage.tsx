import { useEffect } from 'react';
import { ArrowBackRounded } from '@mui/icons-material';
import { Box, Button, Container, Link, Paper, Typography } from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import Footer from '../../../shared/components/Footer';
import Logo from '../../../shared/components/VerticalLogo';

const secoes = [
  { id: 'finalidade', titulo: '1. Finalidade educacional', texto: 'O Tutoria é uma plataforma de apoio à aprendizagem baseada em problemas (PBL), desenvolvida no contexto do projeto de Engenharia de Software da UEFS. Permite organizar turmas, problemas, sessões, frequência e avaliações. Os recursos destinam-se a alunos, tutores e administradores (colegiado), conforme as permissões de cada perfil. A plataforma apoia as atividades pedagógicas e as decisões dos responsáveis acadêmicos, respeitando as normas da instituição.' },
  { id: 'cadastro', titulo: '2. Cadastro e responsabilidades', texto: 'Ao se cadastrar, você declara ter lido e aceitado estes Termos. Forneça informações corretas e mantenha seus dados atualizados. Proteja sua senha e não compartilhe credenciais. Utilize a plataforma com respeito à comunidade acadêmica: não publique conteúdo ofensivo, discriminatório ou ilegal, não exponha dados de terceiros sem autorização e não tente comprometer a segurança ou alterar indevidamente registros e avaliações.' },
  { id: 'privacidade', titulo: '3. Privacidade e proteção de dados (LGPD)', texto: 'O tratamento de dados pessoais deve observar a Lei nº 13.709/2018 (LGPD), com finalidade, necessidade, transparência e segurança. São utilizados dados de cadastro, como nome, matrícula, e-mail e foto, além de registros acadêmicos de turmas, sessões, frequência e avaliações, para viabilizar as funcionalidades educacionais. O acesso segue os perfis e as permissões da aplicação. A operação utiliza serviços de infraestrutura para hospedagem, banco de dados e armazenamento de arquivos. O aceite destes Termos não constitui autorização genérica para outras finalidades.' },
  { id: 'direitos', titulo: '4. Seus direitos e conservação dos dados', texto: 'Você pode solicitar ao suporte confirmação do tratamento, acesso e correção dos dados e exercer os demais direitos previstos na LGPD, incluindo anonimização, bloqueio ou eliminação quando cabíveis. Os registros acadêmicos e os dados cadastrais básicos necessários à sua vinculação e auditoria institucional (como nome, matrícula, e-mail, histórico de notas, avaliações e frequência) são conservados pelo prazo mínimo de 5 (cinco) anos, em conformidade com as obrigações legais e regulatórias aplicáveis ao ambiente educacional. Durante esse período de retenção após a desativação, esses dados permanecem com acesso restrito, sem utilização para envio de comunicações ativas.' },
  { id: 'fotos', titulo: '5. Uso de imagens e fotos de perfil', texto: 'A foto de perfil é obrigatória no cadastro de estudantes para identificação visual no carômetro e apoio à chamada nas atividades PBL. Envie uma foto sua, adequada ao contexto acadêmico e que respeite direitos de imagem. As fotos são armazenadas no Cloudflare R2 e disponibilizadas pela aplicação por URLs assinadas. A visualização segue as permissões das funcionalidades acadêmicas. Essa finalidade não inclui autorização para uso publicitário ou divulgação externa da sua imagem. Em caso de encerramento da conta, a foto de perfil é excluída definitivamente do armazenamento.' },
  { id: 'encerramento', titulo: '6. Desativação e encerramento de conta', texto: 'É possível realizar a desativação da sua conta a qualquer momento diretamente no Tutoria. Ao desativar a conta, o seu acesso ao sistema é bloqueado, sua foto de perfil é excluída e apenas os seus dados acadêmicos (como presenças, faltas justificadas, rubricas, avaliações e dados básicos de vinculação) permanecem mantidos de forma restrita pelo prazo legal de 5 (cinco) anos, sem utilização para outras finalidades. Caso deseje solicitar a reativação da conta ou a exclusão permanente dos dados (quando cabível após o prazo regulatório), procure diretamente o colegiado ou o tutor responsável.' },
  { id: 'servico', titulo: '7. Disponibilidade e alterações dos Termos', texto: 'O serviço pode passar por manutenção, atualização ou interrupções técnicas. Comunique falhas e inconsistências ao suporte e aos responsáveis acadêmicos. Estes Termos podem ser atualizados para refletir mudanças nas funcionalidades e nas obrigações aplicáveis. A versão vigente estará disponível nesta página, com a data de atualização. Dúvidas sobre uso, privacidade e encerramento de conta devem ser encaminhadas à equipe de suporte.' },
];

export default function TermosDeUsoPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const anterior = document.title;
    document.title = 'Termos de Uso | Tutoria';
    window.scrollTo(0, 0);
    return () => { document.title = anterior; };
  }, []);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'var(--tutoria-painel, #FAFAFA)', display: 'flex', flexDirection: 'column' }}>
      <Box
        component="header"
        sx={{
          bgcolor: 'background.paper',
          borderBottom: 1,
          borderColor: 'var(--tutoria-borda, #F5F5F5)',
        }}
      >
        <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 }, py: { xs: 1.25, sm: 1.5 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
            <Box component={RouterLink} to="/" aria-label="Ir para a página inicial" sx={{ display: 'flex', alignItems: 'center' }}>
              <Logo width={140} height={30} />
            </Box>
            <Button
              onClick={() => navigate(-1)}
              color="primary"
              startIcon={<ArrowBackRounded />}
              sx={{ minWidth: 0, px: { xs: 0.5, sm: 1.5 }, borderRadius: 999 }}
            >
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Voltar para Página Anterior</Box>
              <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>Voltar</Box>
            </Button>
          </Box>
        </Container>
      </Box>
      <Container component="main" maxWidth="md" sx={{ py: { xs: 2, sm: 4, md: 6 }, px: { xs: 1.5, sm: 2, md: 3 }, flex: 1 }}>
        <Paper
          component="article"
          elevation={0}
          sx={{
            p: { xs: 2, sm: 4, md: 5 },
            border: 1,
            borderColor: 'var(--tutoria-borda, #EEEEEE)',
            borderRadius: { xs: 2, sm: 3 },
          }}
        >
          <Typography component="h1" variant="h4" sx={{ color: 'primary.main', fontSize: { xs: 25, sm: 36 }, lineHeight: 1.2, fontWeight: 700, mb: 1.5 }}>
            Termos de Uso e Condições de Serviço
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>Versão 1.1 · Atualização: 26 de novembro de 2026</Typography>
          <Typography color="text.secondary" sx={{ lineHeight: 1.75, mb: 3 }}>
            Conheça as condições de uso do Tutoria e como seus dados e sua foto de perfil são utilizados nas atividades acadêmicas.
          </Typography>
          <Box component="nav" aria-label="Seções dos Termos de Uso" sx={{ p: { xs: 1.5, sm: 2 }, bgcolor: 'var(--tutoria-painel, #FAFAFA)', borderLeft: 3, borderColor: 'secondary.main', borderRadius: 1.5, mb: { xs: 3, sm: 4 } }}>
            <Typography variant="subtitle2" sx={{ color: 'text.primary', fontWeight: 700, mb: 0.5 }}>Nesta página</Typography>
            {secoes.map(({ id, titulo }) => <Link key={id} href={`#${id}`} display="block" sx={{ py: 0.45, lineHeight: 1.4 }}>{titulo}</Link>)}
          </Box>
          {secoes.map(({ id, titulo, texto }) => (
            <Box component="section" key={id} id={id} aria-labelledby={`${id}-titulo`} sx={{ mb: { xs: 3, sm: 4 }, scrollMarginTop: 24 }}>
              <Typography id={`${id}-titulo`} component="h2" variant="h6" sx={{ color: 'primary.dark', fontSize: { xs: 17, sm: 20 }, fontWeight: 700, lineHeight: 1.35, mb: 1 }}>
                {titulo}
              </Typography>
              <Typography color="text.secondary" sx={{ lineHeight: 1.8, overflowWrap: 'anywhere' }}>{texto}</Typography>
            </Box>
          ))}
          <Link href="https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm" target="_blank" rel="noopener noreferrer" sx={{ fontWeight: 600 }}>
            Consultar a Lei Geral de Proteção de Dados (LGPD)
          </Link>
        </Paper>
      </Container>
      <Footer />
    </Box>
  );
}
