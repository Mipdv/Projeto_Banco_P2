package com.business;


import com.infrastructure.entity.Conta;
import com.repository.ContaRepository;
import com.repository.EnderecoRepository;
import com.repository.FotoUsuarioRepository;
import com.repository.NegociacaoRepository;
import com.repository.TelefoneRepository;
import com.repository.TransacaoRepository;
import com.repository.UsuarioRepository;
import com.exceptions.ConflictException;
import com.exceptions.ResoucerNotFoundException;
import com.infrastructure.entity.Endereco;
import com.infrastructure.entity.FotoUsuario;
import com.infrastructure.entity.Telefone;
import com.infrastructure.entity.Usuario;
import com.infrastructure.security.JwtUtil;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.Optional;

@Service
@RequiredArgsConstructor

public class BancoService {

    private final UsuarioRepository usuarioRepository;
    private final EnderecoRepository enderecoRepository;
    private final FotoUsuarioRepository fotoUsuarioRepository;
    private final TelefoneRepository telefoneRepository;
    private final ContaRepository contaRepository;
    private final TransacaoRepository transacaoRepository;
    private final NegociacaoRepository negociacaoRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    private static final int IDADE_MINIMA = 18;
    private static final int REDEFINICAO_MAX_FALHAS = 5;
    private static final long REDEFINICAO_JANELA_SEGUNDOS = 15 * 60;
    // Falhas recentes de "esqueci minha senha" por e-mail. Fica em memória: zera ao reiniciar a API
    // e não é compartilhada entre instâncias (suficiente para uma instância só).
    private final Map<String, Deque<Instant>> falhasRedefinicao = new ConcurrentHashMap<>();
    private static final long FOTO_MAX_BYTES = 5L * 1024 * 1024;


    @Transactional
    public Usuario cadastraUsuario(Usuario usuario) {
        validaIdadeMinima(usuario.getDataDeNascimento());
        validaEmail(usuario.getEmail());
        validaSenha(usuario.getSenha());
        validaCpf(usuario.getCpf());
        emailExiste(usuario.getEmail());
        if (usuarioRepository.existsByCpf(usuario.getCpf())) {
            throw new ConflictException("CPF já cadastrado");
        }
        usuario.setAcesso(Acesso.USER);
        usuario.setSenha(passwordEncoder.encode(usuario.getSenha()));
        Usuario salvo = usuarioRepository.save(usuario);
        Conta conta = Conta.builder()
                .usuario(salvo)
                .saldo(BigDecimal.ZERO)
                .limiteCartao(BigDecimal.ZERO)
                .build();
        contaRepository.save(conta);
        return salvo;
    }

    public void validaIdadeMinima(LocalDateTime dataDeNascimento) {
        if (dataDeNascimento == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Data de nascimento é obrigatória");
        }
        int idade = Period.between(dataDeNascimento.toLocalDate(), LocalDate.now()).getYears();
        if (idade < IDADE_MINIMA) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "É necessário ter pelo menos " + IDADE_MINIMA + " anos");
        }
    }

    public void validaEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Obrigatório inserir um Email");
        }
        int arroba = email.indexOf("@");
        if (arroba <= 0 || arroba != email.lastIndexOf("@")) {
            throw new IllegalArgumentException("Email inválido");
        }
        String dominio = email.substring(arroba + 1);
        int ponto = dominio.lastIndexOf(".");
        if (ponto <= 0 || ponto == dominio.length() - 1) {
            throw new IllegalArgumentException("Email inválido");
        }
    }

    public void validaSenha(String senha){
        if(senha == null || senha.isBlank()){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Obrigatório inserir uma senha");
        }
    }

    public String validaCpf(String cpf){
        if(cpf == null || cpf.isBlank()){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Obrigatório inserir o CPF");
        }
        return String.valueOf(cpf.matches( "^(\\d{3}\\.?){3}-?\\d{2}$"));
    }

    public void emailExiste(String email) {
        try {
            boolean existe = emailexiste(email);
            if (existe) {
                throw new ConflictException("Email já cadastrado");
            }
        } catch (ConflictException e) {
            throw new ConflictException("Email já cadastrado");
        }
    }

    public boolean emailexiste(String email) {
        return usuarioRepository.existsByEmail(email);
    }

    public Optional<Usuario> listarUsuario(String email) {
        return usuarioRepository.findByEmail(email);
    }

    // Uso exclusivo do admin (protegido em /admin/** no SecurityConfig)
    public List<Usuario> listarTodos() {
        return usuarioRepository.findAll();
    }

    @Transactional
    public Usuario alterarAcesso(Long id, Acesso acesso) {
        Usuario usuario = usuarioRepository.findById(id).orElseThrow(() ->
                new ResoucerNotFoundException("Usuario nao encontrado"));
        if(acesso == Acesso.USER){
            validaNaoEUltimoAdmin(usuario);
        }
        usuario.setAcesso(acesso);
        return usuarioRepository.save(usuario);
    }

    public Usuario localizaPorId(String token, Long id) {
        Usuario logado = usuarioDoToken(token);
        if (logado.getId().equals(id)) {
            return logado;
        }
        if (logado.getAcesso() != Acesso.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Você só pode consultar os seus próprios dados");
        }
        return usuarioRepository.findById(id).orElseThrow(() ->
                new ResoucerNotFoundException("Usuario nao encontrado"));
    }

    private Usuario usuarioDoToken(String token) {
        String email = jwtUtil.extractUsername(token.substring(7));
        return usuarioRepository.findByEmail(email).orElseThrow(() ->
                new ResoucerNotFoundException("Usuario nao encontrado"));
    }



    @Transactional
    public Usuario atualizarDadosUsuario(String token, Usuario usuario) {
        String email = jwtUtil.extractUsername(token.substring(7));
        Usuario usuarioentity = usuarioRepository.findByEmail(email).orElseThrow(() ->
                new ResoucerNotFoundException("Email não encontrado"));

        if (usuario.getCpf() != null && !usuario.getCpf().equals(usuarioentity.getCpf())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CPF não pode ser alterado");
        }
        if (usuario.getEmail() != null && !usuario.getEmail().equals(usuarioentity.getEmail())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "E-mail não pode ser alterado");
        }

        if (usuario.getNome() != null) {
            usuarioentity.setNome(usuario.getNome());
        }
        if (usuario.getDataDeNascimento() != null) {
            validaIdadeMinima(usuario.getDataDeNascimento());
            usuarioentity.setDataDeNascimento(usuario.getDataDeNascimento());
        }
        if (usuario.getSenha() != null) {
            validaSenha(usuario.getSenha());
            usuarioentity.setSenha(passwordEncoder.encode(usuario.getSenha()));
            usuarioentity.setSenhaAlteradaEm(LocalDateTime.now().truncatedTo(ChronoUnit.SECONDS));
        }
        if (usuario.getObjetivo() != null) {
            usuarioentity.setObjetivo(usuario.getObjetivo());
        }
        if (usuario.getVolume() != null) {
            usuarioentity.setVolume(usuario.getVolume());
        }
        if (usuario.getPerfil() != null) {
            usuarioentity.setPerfil(usuario.getPerfil());
        }
        return usuarioRepository.save(usuarioentity);
    }

    @Transactional
    public Telefone cadastraTelefone(String token, Telefone telefone) {
        String email = jwtUtil.extractUsername(token.substring(7));
        Usuario usuario = usuarioRepository.findByEmail(email).orElseThrow(() ->
                new ResoucerNotFoundException("Email não existe " + email));
        // O vínculo (usuario_id) vem da lista do Usuario, por causa do @JoinColumn em Usuario
        Telefone salvo = telefoneRepository.save(telefone);
        usuario.getTelefone().add(salvo);
        return salvo;
    }

    @Transactional
    public Telefone atualizaTelefone(String token, Long id, Telefone telefone) {
        Telefone entity = usuarioDoToken(token).getTelefone().stream()
                .filter(t -> t.getId().equals(id))
                .findFirst()
                .orElseThrow(() -> new ResoucerNotFoundException("Telefone não encontrado " + id));
        if (telefone.getDdd() != null) {//Caso venha vazio no body - atualizacao parcial
            entity.setDdd(telefone.getDdd());
        }
        if (telefone.getNumero() != null) {
            entity.setNumero(telefone.getNumero());
        }
        return telefoneRepository.save(entity);
    }

    @Transactional
    public Endereco cadastraEndereco(String token, Endereco endereco) {
        String email = jwtUtil.extractUsername(token.substring(7));
        Usuario usuario = usuarioRepository.findByEmail(email).orElseThrow(() ->
                new ResoucerNotFoundException("Email não localizado " + email));
        // O vínculo (usuario_id) vem da lista do Usuario, por causa do @JoinColumn em Usuario
        Endereco salvo = enderecoRepository.save(endereco);
        usuario.getEndereco().add(salvo);
        return salvo;
    }

    @Transactional
    public Endereco atualizaEndereco(String token, Long id, Endereco endereco) {
        Endereco entity = usuarioDoToken(token).getEndereco().stream()
                .filter(e -> e.getId().equals(id))
                .findFirst()
                .orElseThrow(() -> new ResoucerNotFoundException("Endereco não encontrado " + id));
        if (endereco.getRua() != null) {//Caso venha vazio no body - atualizacao parcial
            entity.setRua(endereco.getRua());
        }
        if (endereco.getNumero() != null) {
            entity.setNumero(endereco.getNumero());
        }
        if (endereco.getComplemento() != null) {
            entity.setComplemento(endereco.getComplemento());
        }
        if (endereco.getCidade() != null) {
            entity.setCidade(endereco.getCidade());
        }
        if (endereco.getEstado() != null) {
            entity.setEstado(endereco.getEstado());
        }
        if (endereco.getCep() != null) {
            entity.setCep(endereco.getCep());
        }
        return enderecoRepository.save(entity);
    }

    @Transactional
    public void deletaPorEmail(String token, String email) {
        Usuario logado = usuarioDoToken(token);
        Usuario alvo = logado;
        if (!logado.getEmail().equalsIgnoreCase(email)) {
            if (logado.getAcesso() != Acesso.ADMIN) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Você só pode excluir a sua própria conta");
            }
            alvo = usuarioRepository.findByEmail(email).orElseThrow(() ->
                    new ResoucerNotFoundException("Usuario nao encontrado"));
        }
        validaNaoEUltimoAdmin(alvo);
        contaRepository.findByUsuarioEmail(alvo.getEmail()).ifPresent(conta -> {
            transacaoRepository.deleteByConta(conta);
            negociacaoRepository.deleteByConta(conta);
            contaRepository.delete(conta);
        });
        fotoUsuarioRepository.deleteById(alvo.getId());
        usuarioRepository.delete(alvo);
    }

    public Usuario usuarioLogado(String token) {
        String email = jwtUtil.extractUsername(token.substring(7));
        return usuarioRepository.findByEmail(email).orElseThrow(() ->
                new ResoucerNotFoundException("Usuario nao encontrado"));
    }

    // "Esqueci minha senha": sem servidor de e-mail, a identidade é confirmada por CPF + data de nascimento.
    // Rota pública, então: mensagem única para qualquer falha (não revela se o e-mail existe) e
    // bloqueio temporário depois de várias tentativas erradas.
    @Transactional
    public void redefinirSenha(Usuario dados) {
        String email = dados.getEmail() == null ? "" : dados.getEmail().trim().toLowerCase();
        verificaLimiteRedefinicao(email);

        Usuario usuario = dados.getEmail() == null ? null : usuarioRepository.findByEmail(dados.getEmail().trim()).orElse(null);
        boolean confere = usuario != null
                && dados.getCpf() != null
                && soDigitos(dados.getCpf()).equals(soDigitos(usuario.getCpf()))
                && dados.getDataDeNascimento() != null
                && dados.getDataDeNascimento().toLocalDate().equals(usuario.getDataDeNascimento().toLocalDate());
        if (!confere) {
            registraFalhaRedefinicao(email);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Não foi possível validar os dados informados");
        }

        validaSenha(dados.getSenha());
        if (dados.getSenha().length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A senha deve ter pelo menos 6 caracteres");
        }
        usuario.setSenha(passwordEncoder.encode(dados.getSenha()));
        // Invalida os tokens emitidos antes da troca (mesma regra do PATCH /usuario)
        usuario.setSenhaAlteradaEm(LocalDateTime.now().truncatedTo(ChronoUnit.SECONDS));
        usuarioRepository.save(usuario);
        falhasRedefinicao.remove(email);
    }

    private void verificaLimiteRedefinicao(String email) {
        Deque<Instant> falhas = falhasRedefinicao.get(email);
        if (falhas == null) {
            return;
        }
        synchronized (falhas) {
            Instant corte = Instant.now().minusSeconds(REDEFINICAO_JANELA_SEGUNDOS);
            while (!falhas.isEmpty() && falhas.peekFirst().isBefore(corte)) {
                falhas.pollFirst();
            }
            if (falhas.size() >= REDEFINICAO_MAX_FALHAS) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                        "Muitas tentativas. Tente novamente em alguns minutos");
            }
        }
    }

    private void registraFalhaRedefinicao(String email) {
        if (falhasRedefinicao.size() > 5000) { // evita crescer sem limite com e-mails aleatórios
            Instant corte = Instant.now().minusSeconds(REDEFINICAO_JANELA_SEGUNDOS);
            falhasRedefinicao.values().removeIf(d -> d.isEmpty() || d.peekLast().isBefore(corte));
        }
        Deque<Instant> falhas = falhasRedefinicao.computeIfAbsent(email, k -> new ArrayDeque<>());
        synchronized (falhas) {
            falhas.addLast(Instant.now());
        }
    }

    private String soDigitos(String valor) {
        return valor == null ? "" : valor.replaceAll("\\D", "");
    }

    // Troca de e-mail: exige a senha atual. O e-mail é o "subject" do JWT, então o token antigo
    // deixa de valer e um novo é devolvido para o usuário continuar logado.
    @Transactional
    public String alterarEmail(String token, Usuario dados) {
        Usuario logado = usuarioDoToken(token);
        if (dados.getSenha() == null || !passwordEncoder.matches(dados.getSenha(), logado.getSenha())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Senha incorreta");
        }
        String novoEmail = dados.getEmail() == null ? null : dados.getEmail().trim();
        validaEmail(novoEmail);
        if (novoEmail.equalsIgnoreCase(logado.getEmail())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O novo e-mail é igual ao atual");
        }
        emailExiste(novoEmail);
        logado.setEmail(novoEmail);
        usuarioRepository.save(logado);
        return "Bearer " + jwtUtil.generateToken(novoEmail);
    }

    @Transactional
    public void salvarFoto(String token, MultipartFile arquivo) {
        Usuario logado = usuarioDoToken(token);
        if (arquivo == null || arquivo.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envie uma imagem");
        }
        if (arquivo.getSize() > FOTO_MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE, "A foto deve ter no máximo 5 MB");
        }
        try {
            byte[] bytes = arquivo.getBytes();
            // O tipo vem do conteúdo do arquivo, não do nome nem do cabeçalho enviado pelo cliente
            String tipo = detectaTipoImagem(bytes);
            if (tipo == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Formato inválido. Use JPG, PNG ou WebP");
            }
            fotoUsuarioRepository.save(new FotoUsuario(logado.getId(), tipo, bytes));
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Não foi possível ler o arquivo");
        }
    }

    public Optional<FotoUsuario> buscarFoto(String token) {
        return fotoUsuarioRepository.findById(usuarioDoToken(token).getId());
    }

    @Transactional
    public void removerFoto(String token) {
        fotoUsuarioRepository.deleteById(usuarioDoToken(token).getId());
    }

    private String detectaTipoImagem(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') {
            return "image/png";
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "image/webp";
        }
        return null;
    }

    private void validaNaoEUltimoAdmin(Usuario alvo) {
        if (alvo.getAcesso() ==Acesso.ADMIN && usuarioRepository.countByAcesso(Acesso.ADMIN) <= 1){
    throw new ConflictException("Não é possível remover o último adminstrador");
        }
    }

}
