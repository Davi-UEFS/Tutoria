[1mdiff --git a/backend/src/main/java/com/Wonderwall/tutoria/dto/response/chamada/ItemChamadaResponseDTO.java b/backend/src/main/java/com/Wonderwall/tutoria/dto/response/chamada/ItemChamadaResponseDTO.java[m
[1mindex 96245e2..98bed7e 100644[m
[1m--- a/backend/src/main/java/com/Wonderwall/tutoria/dto/response/chamada/ItemChamadaResponseDTO.java[m
[1m+++ b/backend/src/main/java/com/Wonderwall/tutoria/dto/response/chamada/ItemChamadaResponseDTO.java[m
[36m@@ -3,12 +3,13 @@[m [mpackage com.Wonderwall.tutoria.dto.response.chamada;[m
 import java.util.UUID;[m
 [m
 public record ItemChamadaResponseDTO([m
[31m-        UUID alunoId,[m
[31m-        String nome,[m
[31m-        String matricula,[m
[31m-        String fotoPerfilUrl,[m
[31m-        boolean presente,[m
[31m-        UUID papelId,[m
[31m-        String papelNome,[m
[31m-        String observacaoIndividual[m
[31m-) {}[m
[32m+[m[32m                UUID alunoId,[m
[32m+[m[32m                UUID participacaoId,[m
[32m+[m[32m                String nome,[m
[32m+[m[32m                String matricula,[m
[32m+[m[32m                String fotoPerfilUrl,[m
[32m+[m[32m                boolean presente,[m
[32m+[m[32m                UUID papelId,[m
[32m+[m[32m                String papelNome,[m
[32m+[m[32m                String observacaoIndividual) {[m
[32m+[m[32m}[m
[1mdiff --git a/backend/src/main/java/com/Wonderwall/tutoria/service/ChamadaService.java b/backend/src/main/java/com/Wonderwall/tutoria/service/ChamadaService.java[m
[1mindex 94b38f7..0974160 100644[m
[1m--- a/backend/src/main/java/com/Wonderwall/tutoria/service/ChamadaService.java[m
[1m+++ b/backend/src/main/java/com/Wonderwall/tutoria/service/ChamadaService.java[m
[36m@@ -41,12 +41,14 @@[m [mpublic class ChamadaService {[m
             throw new AutorizacaoInvalidaException("Tutor não tem permissão para realizar chamada nesta turma");[m
         }[m
 [m
[31m-        // 3. Validação em memória para impedir papéis duplicados na mesma sessão (ex: 2 Coordenadores)[m
[32m+[m[32m        // 3. Validação em memória para impedir papéis duplicados na mesma sessão (ex: 2[m
[32m+[m[32m        // Coordenadores)[m
         Set<UUID> papeisAtribuidos = new HashSet<>();[m
         for (var item : requestDTO.participacoes()) {[m
             if (item.papelId() != null) {[m
                 if (!papeisAtribuidos.add(item.papelId())) {[m
[31m-                    throw new RegraDeNegocioException("Não é permitido atribuir o mesmo papel para múltiplos alunos na sessão");[m
[32m+[m[32m                    throw new RegraDeNegocioException([m
[32m+[m[32m                            "Não é permitido atribuir o mesmo papel para múltiplos alunos na sessão");[m
                 }[m
             }[m
         }[m
[36m@@ -59,7 +61,8 @@[m [mpublic class ChamadaService {[m
                     .existsByAluno_IdAndTurma_IdAndAtivaTrue(item.alunoId(), turma.getId());[m
 [m
             if (!alunoMatriculado) {[m
[31m-                throw new RegraDeNegocioException("Aluno com ID " + item.alunoId() + " não está matriculado nesta turma");[m
[32m+[m[32m                throw new RegraDeNegocioException([m
[32m+[m[32m                        "Aluno com ID " + item.alunoId() + " não está matriculado nesta turma");[m
             }[m
 [m
             // Trata o papel (NULL se não informado)[m
[36m@@ -69,7 +72,8 @@[m [mpublic class ChamadaService {[m
                     throw new RegraDeNegocioException("Não é permitido atribuir papel para um aluno ausente");[m
                 }[m
                 papel = papelRepository.findById(item.papelId())[m
[31m-                        .orElseThrow(() -> new ResourceNotFoundException("Papel não encontrado com ID: " + item.papelId()));[m
[32m+[m[32m                        .orElseThrow([m
[32m+[m[32m                                () -> new ResourceNotFoundException("Papel não encontrado com ID: " + item.papelId()));[m
             }[m
 [m
             // Busca participação existente ou cria uma nova (Upsert)[m
[36m@@ -142,14 +146,14 @@[m [mpublic class ChamadaService {[m
 [m
                     return new ItemChamadaResponseDTO([m
                             aluno.getId(),[m
[32m+[m[32m                            participacao != null ? participacao.getId() : null,[m
                             aluno.getNome(),[m
                             aluno.getMatricula(),[m
                             fotoService.gerarUrlAssinada(aluno.getFotoPerfilUrl(), 3600),[m
                             presente,[m
                             papelId,[m
                             papelNome,[m
[31m-                            observacao[m
[31m-                    );[m
[32m+[m[32m                            observacao);[m
                 })[m
                 .sorted(Comparator.comparing(ItemChamadaResponseDTO::nome, String.CASE_INSENSITIVE_ORDER))[m
                 .toList();[m
[36m@@ -160,7 +164,6 @@[m [mpublic class ChamadaService {[m
                 turma.getNome(),[m
                 sessao.getDataPlanejada(),[m
                 sessao.getHorarioChamadaRealizada(),[m
[31m-                itens[m
[31m-        );[m
[32m+[m[32m                itens);[m
     }[m
 }[m
[1mdiff --git a/frontend/src/feature/chamada/components/AlunoChamadaCard.tsx b/frontend/src/feature/chamada/components/AlunoChamadaCard.tsx[m
[1mindex f9aee26..9c09a01 100644[m
[1m--- a/frontend/src/feature/chamada/components/AlunoChamadaCard.tsx[m
[1m+++ b/frontend/src/feature/chamada/components/AlunoChamadaCard.tsx[m
[36m@@ -8,18 +8,13 @@[m [mimport {[m
   Button,[m
   Menu,[m
   MenuItem,[m
[31m-  TextField,[m
[31m-  Dialog,[m
[31m-  DialogTitle,[m
[31m-  DialogContent,[m
[31m-  DialogActions,[m
 } from '@mui/material';[m
 import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';[m
 import CheckIcon from '@mui/icons-material/Check';[m
[31m-import AddIcon from '@mui/icons-material/Add';[m
[31m-[m
[32m+[m[32mimport { TagsAluno } from './TagsAluno';[m
 export interface AlunoChamada {[m
   id: string;[m
[32m+[m[32m  participacaoId?: string | null;[m
   nome: string;[m
   fotoUrl?: string;[m
   presente: boolean;[m
[36m@@ -49,10 +44,6 @@[m [mexport const AlunoChamadaCard: React.FC<AlunoChamadaCardProps> = ({[m
   const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);[m
   const openMenu = Boolean(anchorEl);[m
 [m
[31m-  // Estado do Dialog de Adicionar Tag[m
[31m-  const [dialogOpen, setDialogOpen] = useState(false);[m
[31m-  const [novaTag, setNovaTag] = useState('');[m
[31m-[m
   const handleTogglePresenca = () => {[m
     const novoPresente = !aluno.presente;[m
     onUpdateAluno({[m
[36m@@ -71,16 +62,6 @@[m [mexport const AlunoChamadaCard: React.FC<AlunoChamadaCardProps> = ({[m
     setAnchorEl(null);[m
   };[m
 [m
[31m-  const handleAddTag = () => {[m
[31m-    if (novaTag.trim()) {[m
[31m-      onUpdateAluno({[m
[31m-        ...aluno,[m
[31m-        tags: [...aluno.tags, novaTag.trim()],[m
[31m-      });[m
[31m-      setNovaTag('');[m
[31m-      setDialogOpen(false);[m
[31m-    }[m
[31m-  };[m
 [m
   const handleRemoveTag = (tagToRemove: string) => {[m
     onUpdateAluno({[m
[36m@@ -207,83 +188,47 @@[m [mexport const AlunoChamadaCard: React.FC<AlunoChamadaCardProps> = ({[m
         />[m
       </Box>[m
 [m
[31m-      {/* Linha Inferior: Listagem de Tags e Botão Adicionar */}[m
[31m-      <Box display="flex" flexWrap="wrap" gap={1} alignItems="center" mt={2}>[m
[31m-        {aluno.tags.map((tag) => ([m
[31m-          <Chip[m
[31m-            key={tag}[m
[31m-            label={tag}[m
[31m-            onDelete={() => handleRemoveTag(tag)}[m
[31m-            size="small"[m
[31m-            sx={{[m
[31m-              backgroundColor: '#E8F1F8',[m
[31m-              color: '#0066B3',[m
[31m-              fontWeight: 600,[m
[31m-              fontSize: '12px',[m
[31m-              borderRadius: '6px',[m
[31m-            }}[m
[31m-          />[m
[31m-        ))}[m
[31m-[m
[31m-        <Button[m
[31m-          size="small"[m
[31m-          startIcon={<AddIcon fontSize="small" />}[m
[31m-          onClick={() => {[m
[31m-            if (aluno.presente) {[m
[31m-              setDialogOpen(true);[m
[31m-            }[m
[31m-          }}[m
[31m-          disabled={!aluno.presente}[m
[31m-          title={[m
[31m-            !aluno.presente[m
[31m-              ? 'Não é possível adicionar tags para um aluno ausente'[m
[31m-              : 'Adicionar nova tag'[m
[31m-          }[m
[31m-          sx={{[m
[31m-            borderStyle: 'dashed',[m
[31m-            borderWidth: '1px',[m
[31m-            borderColor: aluno.presente ? '#0066B3' : '#CBD5E1',[m
[31m-            color: aluno.presente ? '#0066B3' : '#94A3B8',[m
[31m-            textTransform: 'none',[m
[31m-            fontSize: '12px',[m
[31m-            fontWeight: 600,[m
[31m-            borderRadius: '6px',[m
[31m-            py: 0.2,[m
[31m-            px: 1,[m
[31m-            cursor: aluno.presente ? 'pointer' : 'not-allowed',[m
[31m-            '&.Mui-disabled': {[m
[31m-              borderColor: '#CBD5E1',[m
[31m-              color: '#94A3B8',[m
[31m-            },[m
[31m-          }}[m
[31m-        >[m
[31m-          Adicionar tag[m
[31m-        </Button>[m
[31m-      </Box>[m
[31m-[m
[31m-      {/* Modal para Adicionar Tag */}[m
[31m-      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)}>[m
[31m-        <DialogTitle sx={{ fontSize: '16px', fontWeight: 700 }}>[m
[31m-          Adicionar tag/observação[m
[31m-        </DialogTitle>[m
[31m-        <DialogContent>[m
[31m-          <TextField[m
[31m-            autoFocus[m
[31m-            fullWidth[m
[31m-            size="small"[m
[31m-            placeholder="Ex: Usou celular, Conversa paralela"[m
[31m-            value={novaTag}[m
[31m-            onChange={(e) => setNovaTag(e.target.value)}[m
[31m-            sx={{ mt: 1 }}[m
[31m-          />[m
[31m-        </DialogContent>[m
[31m-        <DialogActions sx={{ px: 3, pb: 2 }}>[m
[31m-          <Button onClick={() => setDialogOpen(false)}>Cancelar</Button>[m
[31m-          <Button variant="contained" onClick={handleAddTag} disabled={!novaTag.trim()}>[m
[31m-            Adicionar[m
[31m-          </Button>[m
[31m-        </DialogActions>[m
[31m-      </Dialog>[m
[32m+[m[32m      {/* {/* Observações anteriores, registradas pelo fluxo antigo */}[m
[32m+[m[32m      {aluno.tags.length > 0 && ([m
[32m+[m[32m        <Box mt={2}>[m
[32m+[m[32m          <Typography[m
[32m+[m[32m            variant="caption"[m
[32m+[m[32m            color="text.secondary"[m
[32m+[m[32m            sx={{ display: 'block', mb: 1 }}[m
[32m+[m[32m          >[m
[32m+[m[32m            Observações anteriores[m
[32m+[m[32m          </Typography>[m
[32m+[m
[32m+[m[32m          <Box display="flex" flexWrap="wrap" gap={1}>[m
[32m+[m[32m            {aluno.tags.map((tag, indice) => ([m
[32m+[m[32m              <Chip[m
[32m+[m[32m                key={`${tag}-${indice}`}[m
[32m+[m[32m                label={tag}[m
[32m+[m[32m                size="small"[m
[32m+[m[32m                onDelete={[m
[32m+[m[32m                  aluno.presente[m
[32m+[m[32m                    ? () => handleRemoveTag(tag)[m
[32m+[m[32m                    : undefined[m
[32m+[m[32m                }[m
[32m+[m[32m                sx={{[m
[32m+[m[32m                  backgroundColor: '#E8F1F8',[m
[32m+[m[32m                  color: '#0066B3',[m
[32m+[m[32m                  fontSize: 12,[m
[32m+[m[32m                  maxWidth: '100%',[m
[32m+[m[32m                }}[m
[32m+[m[32m              />[m
[32m+[m[32m            ))}[m
[32m+[m[32m          </Box>[m
[32m+[m[32m        </Box>[m
[32m+[m[32m      )}[m
[32m+[m
[32m+[m[32m      <TagsAluno[m
[32m+[m[32m        key={`${aluno.id}-${aluno.participacaoId ?? 'pendente'}`}[m
[32m+[m[32m        participacaoId={aluno.participacaoId}[m
[32m+[m[32m        nome={aluno.nome}[m
[32m+[m[32m        fotoUrl={aluno.fotoUrl}[m
[32m+[m[32m        presente={aluno.presente}[m
[32m+[m[32m      />[m
     </Paper>[m
   );[m
 };[m
\ No newline at end of file[m
[1mdiff --git a/frontend/src/feature/chamada/pages/ChamadaPage.tsx b/frontend/src/feature/chamada/pages/ChamadaPage.tsx[m
[1mindex 7183761..0b4cf02 100644[m
[1m--- a/frontend/src/feature/chamada/pages/ChamadaPage.tsx[m
[1m+++ b/frontend/src/feature/chamada/pages/ChamadaPage.tsx[m
[36m@@ -140,6 +140,7 @@[m [mexport const ChamadaPage: React.FC = () => {[m
 [m
           return {[m
             id: item.alunoId,[m
[32m+[m[32m            participacaoId: item.participacaoId ?? null,[m
             nome: item.nome,[m
             fotoUrl: item.fotoPerfilUrl || undefined,[m
             presente: item.presente,[m
[36m@@ -346,6 +347,7 @@[m [mexport const ChamadaPage: React.FC = () => {[m
       };[m
 [m
       await chamadaService.salvarChamada(payload);[m
[32m+[m[32m      await carregarChamadaDaSessao(sessaoId, papeis);[m
 [m
       setSnackbar({[m
         open: true,[m
[36m@@ -457,149 +459,149 @@[m [mexport const ChamadaPage: React.FC = () => {[m
           </nav>[m
         </div>[m
 [m
[31m-        [m
[32m+[m
         {/* Abas da Sala */}[m
[31m-        [m
[32m+[m
 [m
         {/* Seção Principal da Sessão Atual */}[m
[31m-        [m
[31m-          <Box sx={{ mt: 3}}>[m
[31m-            {loading ? ([m
[31m-              <Box display="flex" justifyContent="center" py={6}>[m
[31m-                <CircularProgress sx={{ color: '#0066B3' }} />[m
[31m-              </Box>[m
[31m-            ) : sessaoId || sessao ? ([m
[31m-              <>[m
[31m-                {/* Header com Ações da Sessão Ativa */}[m
[31m-                <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>[m
[31m-                  <Box>[m
[31m-                    <Typography variant="h5" sx={{ fontWeight: 800, color: theme => theme.palette.secondary.main }}>[m
[31m-                      {numeroSessao > 0 ? `Sessão ${numeroSessao}` : 'Sessão de Tutoria'}[m
[31m-                    </Typography>[m
[31m-                    <Typography variant="caption" color="text.secondary">[m
[31m-                      {dataHoraFormatada}[m
[31m-                    </Typography>[m
[31m-                  </Box>[m
[31m-[m
[31m-                  <Stack direction="row" spacing={1.5} alignItems="center">[m
[31m-                    <Button[m
[31m-                      variant="outlined"[m
[31m-                      startIcon={salvando ? <CircularProgress size={18} /> : <SaveIcon />}[m
[31m-                      onClick={handleSalvarChamada}[m
[31m-                      disabled={salvando || loading}[m
[31m-                      sx={{[m
[31m-                        borderColor: '#0066B3',[m
[31m-                        color: '#0066B3',[m
[31m-                        textTransform: 'none',[m
[31m-                        fontWeight: 700,[m
[31m-                        borderRadius: 2.5,[m
[31m-                        px: 2.5,[m
[31m-                        py: 1.2,[m
[31m-                        '&:hover': {[m
[31m-                          borderColor: '#004C87',[m
[31m-                          backgroundColor: '#F0F7FF',[m
[31m-                        },[m
[31m-                      }}[m
[31m-                    >[m
[31m-                      {salvando ? 'Salvando...' : 'Salvar chamada'}[m
[31m-                    </Button>[m
[31m-[m
[31m-                    <Button[m
[31m-                      variant="contained"[m
[31m-                      startIcon={<AssignmentTurnedInIcon />}[m
[31m-                      onClick={handleIniciarAvaliacao}[m
[31m-                      disabled={salvando || loading}[m
[31m-                      sx={{[m
[31m-                        backgroundColor: '#FF5722',[m
[31m-                        textTransform: 'none',[m
[31m-                        fontWeight: 700,[m
[31m-                        borderRadius: 2.5,[m
[31m-                        px: 2.5,[m
[31m-                        py: 1.2,[m
[31m-                        boxShadow: 'none',[m
[31m-                        '&:hover': {[m
[31m-                          backgroundColor: '#E64A19',[m
[31m-                          boxShadow: 'none',[m
[31m-                        },[m
[31m-                      }}[m
[31m-                    >[m
[31m-                      Iniciar avaliação[m
[31m-                    </Button>[m
[31m-                  </Stack>[m
[32m+[m
[32m+[m[32m        <Box sx={{ mt: 3 }}>[m
[32m+[m[32m          {loading ? ([m
[32m+[m[32m            <Box display="flex" justifyContent="center" py={6}>[m
[32m+[m[32m              <CircularProgress sx={{ color: '#0066B3' }} />[m
[32m+[m[32m            </Box>[m
[32m+[m[32m          ) : sessaoId || sessao ? ([m
[32m+[m[32m            <>[m
[32m+[m[32m              {/* Header com Ações da Sessão Ativa */}[m
[32m+[m[32m              <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>[m
[32m+[m[32m                <Box>[m
[32m+[m[32m                  <Typography variant="h5" sx={{ fontWeight: 800, color: theme => theme.palette.secondary.main }}>[m
[32m+[m[32m                    {numeroSessao > 0 ? `Sessão ${numeroSessao}` : 'Sessão de Tutoria'}[m
[32m+[m[32m                  </Typography>[m
[32m+[m[32m                  <Typography variant="caption" color="text.secondary">[m
[32m+[m[32m                    {dataHoraFormatada}[m
[32m+[m[32m                  </Typography>[m
                 </Box>[m
 [m
[31m-                {/* Lista de Alunos na Chamada */}[m
[31m-                {alunos.length > 0 ? ([m
[31m-                  alunos.map((aluno) => ([m
[31m-                    <AlunoChamadaCard[m
[31m-                      key={aluno.id}[m
[31m-                      aluno={aluno}[m
[31m-                      cargosIndisponiveis={alunos[m
[31m-                        .filter((outroAluno) => outroAluno.id !== aluno.id)[m
[31m-                        .map((outroAluno) => outroAluno.cargo)}[m
[31m-                      onUpdateAluno={handleUpdateAluno}[m
[31m-                    />[m
[31m-                  ))[m
[31m-                ) : ([m
[31m-                  <Alert severity="info">[m
[31m-                    Nenhum aluno encontrado para a chamada desta sessão.[m
[31m-                  </Alert>[m
[31m-                )}[m
[31m-[m
[31m-                {sessao?.status === 'EM_ANDAMENTO' && ([m
[32m+[m[32m                <Stack direction="row" spacing={1.5} alignItems="center">[m
[32m+[m[32m                  <Button[m
[32m+[m[32m                    variant="outlined"[m
[32m+[m[32m                    startIcon={salvando ? <CircularProgress size={18} /> : <SaveIcon />}[m
[32m+[m[32m                    onClick={handleSalvarChamada}[m
[32m+[m[32m                    disabled={salvando || loading}[m
[32m+[m[32m                    sx={{[m
[32m+[m[32m                      borderColor: '#0066B3',[m
[32m+[m[32m                      color: '#0066B3',[m
[32m+[m[32m                      textTransform: 'none',[m
[32m+[m[32m                      fontWeight: 700,[m
[32m+[m[32m                      borderRadius: 2.5,[m
[32m+[m[32m                      px: 2.5,[m
[32m+[m[32m                      py: 1.2,[m
[32m+[m[32m                      '&:hover': {[m
[32m+[m[32m                        borderColor: '#004C87',[m
[32m+[m[32m                        backgroundColor: '#F0F7FF',[m
[32m+[m[32m                      },[m
[32m+[m[32m                    }}[m
[32m+[m[32m                  >[m
[32m+[m[32m                    {salvando ? 'Salvando...' : 'Salvar chamada'}[m
[32m+[m[32m                  </Button>[m
[32m+[m
                   <Button[m
[31m-                    fullWidth[m
                     variant="contained"[m
[31m-                    onClick={() => setConfirmarFinalizacao(true)}[m
[31m-                    disabled={salvando || finalizando}[m
[32m+[m[32m                    startIcon={<AssignmentTurnedInIcon />}[m
[32m+[m[32m                    onClick={handleIniciarAvaliacao}[m
[32m+[m[32m                    disabled={salvando || loading}[m
                     sx={{[m
[31m-                      mt: 3,[m
[31m-                      backgroundColor: '#D32F2F',[m
[32m+[m[32m                      backgroundColor: '#FF5722',[m
                       textTransform: 'none',[m
                       fontWeight: 700,[m
                       borderRadius: 2.5,[m
[32m+[m[32m                      px: 2.5,[m
                       py: 1.2,[m
[31m-                      '&:hover': { backgroundColor: '#B71C1C' },[m
[32m+[m[32m                      boxShadow: 'none',[m
[32m+[m[32m                      '&:hover': {[m
[32m+[m[32m                        backgroundColor: '#E64A19',[m
[32m+[m[32m                        boxShadow: 'none',[m
[32m+[m[32m                      },[m
                     }}[m
                   >[m
[31m-                    Finalizar sessão[m
[32m+[m[32m                    Iniciar avaliação[m
                   </Button>[m
[31m-                )}[m
[31m-              </>[m
[31m-            ) : ([m
[31m-              /* Estado Sem Sessão Em Andamento */[m
[31m-              <Stack sx={{ width: '100%', alignItems: 'center', mt: 4 }}>[m
[31m-                <Typography[m
[31m-                  sx={{[m
[31m-                    margin: '32px 0 24px',[m
[31m-                    textAlign: 'center',[m
[31m-                    color: '#7c8a9c',[m
[31m-                    fontFamily: "'Poppins', sans-serif",[m
[31m-                  }}[m
[31m-                >[m
[31m-                  {planejada ? 'Há uma sessão planejada para hoje!' : 'Não há nenhuma sessão em andamento.'}[m
[31m-                </Typography>[m
[32m+[m[32m                </Stack>[m
[32m+[m[32m              </Box>[m
 [m
[32m+[m[32m              {/* Lista de Alunos na Chamada */}[m
[32m+[m[32m              {alunos.length > 0 ? ([m
[32m+[m[32m                alunos.map((aluno) => ([m
[32m+[m[32m                  <AlunoChamadaCard[m
[32m+[m[32m                    key={aluno.id}[m
[32m+[m[32m                    aluno={aluno}[m
[32m+[m[32m                    cargosIndisponiveis={alunos[m
[32m+[m[32m                      .filter((outroAluno) => outroAluno.id !== aluno.id)[m
[32m+[m[32m                      .map((outroAluno) => outroAluno.cargo)}[m
[32m+[m[32m                    onUpdateAluno={handleUpdateAluno}[m
[32m+[m[32m                  />[m
[32m+[m[32m                ))[m
[32m+[m[32m              ) : ([m
[32m+[m[32m                <Alert severity="info">[m
[32m+[m[32m                  Nenhum aluno encontrado para a chamada desta sessão.[m
[32m+[m[32m                </Alert>[m
[32m+[m[32m              )}[m
[32m+[m
[32m+[m[32m              {sessao?.status === 'EM_ANDAMENTO' && ([m
                 <Button[m
[32m+[m[32m                  fullWidth[m
                   variant="contained"[m
[31m-                  startIcon={<AddIcon />}[m
[31m-                  onClick={onClickCriarOuAbrir}[m
[32m+[m[32m                  onClick={() => setConfirmarFinalizacao(true)}[m
[32m+[m[32m                  disabled={salvando || finalizando}[m
                   sx={{[m
[31m-                    maxWidth: '360px',[m
[31m-                    backgroundColor: '#0066B3',[m
[31m-                    fontFamily: "'Poppins', sans-serif",[m
[31m-                    fontWeight: 600,[m
[31m-                    borderRadius: 2,[m
[32m+[m[32m                    mt: 3,[m
[32m+[m[32m                    backgroundColor: '#D32F2F',[m
[32m+[m[32m                    textTransform: 'none',[m
[32m+[m[32m                    fontWeight: 700,[m
[32m+[m[32m                    borderRadius: 2.5,[m
                     py: 1.2,[m
[31m-                    px: 3,[m
[32m+[m[32m                    '&:hover': { backgroundColor: '#B71C1C' },[m
                   }}[m
                 >[m
[31m-                  {planejada ? 'Abrir sessão planejada' : 'Criar nova sessão'}[m
[32m+[m[32m                  Finalizar sessão[m
                 </Button>[m
[31m-              </Stack>[m
[31m-            )}[m
[31m-          </Box>[m
[31m-        [m
[32m+[m[32m              )}[m
[32m+[m[32m            </>[m
[32m+[m[32m          ) : ([m
[32m+[m[32m            /* Estado Sem Sessão Em Andamento */[m
[32m+[m[32m            <Stack sx={{ width: '100%', alignItems: 'center', mt: 4 }}>[m
[32m+[m[32m              <Typography[m
[32m+[m[32m                sx={{[m
[32m+[m[32m                  margin: '32px 0 24px',[m
[32m+[m[32m                  textAlign: 'center',[m
[32m+[m[32m                  color: '#7c8a9c',[m
[32m+[m[32m                  fontFamily: "'Poppins', sans-serif",[m
[32m+[m[32m                }}[m
[32m+[m[32m              >[m
[32m+[m[32m                {planejada ? 'Há uma sessão planejada para hoje!' : 'Não há nenhuma sessão em andamento.'}[m
[32m+[m[32m              </Typography>[m
[32m+[m
[32m+[m[32m              <Button[m
[32m+[m[32m                variant="contained"[m
[32m+[m[32m                startIcon={<AddIcon />}[m
[32m+[m[32m                onClick={onClickCriarOuAbrir}[m
[32m+[m[32m                sx={{[m
[32m+[m[32m                  maxWidth: '360px',[m
[32m+[m[32m                  backgroundColor: '#0066B3',[m
[32m+[m[32m                  fontFamily: "'Poppins', sans-serif",[m
[32m+[m[32m                  fontWeight: 600,[m
[32m+[m[32m                  borderRadius: 2,[m
[32m+[m[32m                  py: 1.2,[m
[32m+[m[32m                  px: 3,[m
[32m+[m[32m                }}[m
[32m+[m[32m              >[m
[32m+[m[32m                {planejada ? 'Abrir sessão planejada' : 'Criar nova sessão'}[m
[32m+[m[32m              </Button>[m
[32m+[m[32m            </Stack>[m
[32m+[m[32m          )}[m
[32m+[m[32m        </Box>[m
[32m+[m
 [m
         {/* Dialog para Criar Nova Sessão */}[m
         <Dialog open={sessaoCriacao} onClose={() => setSessaoCriacao(false)} fullWidth maxWidth="xs">[m
[1mdiff --git a/frontend/src/feature/chamada/services/chamadaService.ts b/frontend/src/feature/chamada/services/chamadaService.ts[m
[1mindex 5f26a24..271d7eb 100644[m
[1m--- a/frontend/src/feature/chamada/services/chamadaService.ts[m
[1m+++ b/frontend/src/feature/chamada/services/chamadaService.ts[m
[36m@@ -8,6 +8,7 @@[m [mexport interface Papel {[m
 [m
 export interface ItemChamadaResponse {[m
   alunoId: string;[m
[32m+[m[32m  participacaoId?: string | null;[m
   nome: string;[m
   matricula: string;[m
   fotoPerfilUrl?: string | null;[m
