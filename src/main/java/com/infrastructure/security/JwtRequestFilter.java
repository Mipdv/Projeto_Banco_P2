package com.infrastructure.security;
import com.repository.UsuarioRepository;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.LocalDateTime;
import java.time.ZoneId;

// Define a classe JwtRequestFilter, que estende OncePerRequestFilter
public class JwtRequestFilter extends OncePerRequestFilter {

    // Define propriedades para armazenar instâncias de JwtUtil e UserDetailsService
    private final JwtUtil jwtUtil;
    private final UserDetailsService userDetailsService;
    private final UsuarioRepository usuarioRepository;

    // Construtor que inicializa as propriedades com instâncias fornecidas
    public JwtRequestFilter(JwtUtil jwtUtil, UserDetailsService userDetailsService, UsuarioRepository usuarioRepository) {
        this.jwtUtil = jwtUtil;
        this.userDetailsService = userDetailsService;
        this.usuarioRepository = usuarioRepository;
    }

    // Método chamado uma vez por requisição para processar o filtro
    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {

        // Obtém o valor do header "Authorization" da requisição
            final String authorizationHeader = request.getHeader("Authorization");

        // Verifica se o cabeçalho existe e começa com "Bearer "
        if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
            // Extrai o token JWT do cabeçalho
            final String token = authorizationHeader.substring(7);
            final String username;
            final UserDetails userDetails;
            try {
                // Extrai o nome de usuário do token JWT
                username = jwtUtil.extractUsername(token);
                // Carrega os detalhes do usuário a partir do nome de usuário
                userDetails = userDetailsService.loadUserByUsername(username);
                if (emitidoAntesDaTrocaDeSenha(token, username)) {
                    naoAutorizado(response, "Sessão expirada, faça login novamente");
                    return;
                }
            } catch (JwtException | IllegalArgumentException e) {
                naoAutorizado(response, "Token inválido ou expirado");
                return;
            } catch (UsernameNotFoundException e) {
                naoAutorizado(response, "Usuário do token não existe mais");
                return;
            }

            // Se o nome de usuário não for nulo e o usuário não estiver autenticado ainda
            if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                // Valida o token JWT
                if (jwtUtil.validateToken(token, username)) {
                    // Cria um objeto de autenticação com as informações do usuário
                    UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                            userDetails, null, userDetails.getAuthorities());
                    // Define a autenticação no contexto de segurança
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                }
            }
        }

        // Continua a cadeia de filtros, permitindo que a requisição prossiga
        chain.doFilter(request, response);
    }

    private boolean emitidoAntesDaTrocaDeSenha(String token, String username) {
        LocalDateTime senhaAlteradaEm = usuarioRepository.findByEmail(username)
                .map(usuario -> usuario.getSenhaAlteradaEm())
                .orElse(null);
        if (senhaAlteradaEm == null) {
            return false;
        }
        LocalDateTime emitidoEm = LocalDateTime.ofInstant(jwtUtil.extractIssuedAt(token).toInstant(), ZoneId.systemDefault());
        return emitidoEm.isBefore(senhaAlteradaEm);
    }

    private void naoAutorizado(HttpServletResponse response, String mensagem) throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"message\":\"" + mensagem + "\"}");
    }
}
