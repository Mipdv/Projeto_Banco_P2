package com.business;

import com.infrastructure.entity.Contato;
import com.repository.ContatoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ContatoService {

    private final ContatoRepository contatoRepository;
    private final BancoService bancoService;

    public Contato registra(Contato pedido) {
        String email = pedido.getEmail() == null ? null : pedido.getEmail().trim();
        bancoService.validaEmail(email);
        String telefone = pedido.getTelefone() == null ? "" : pedido.getTelefone().replaceAll("\\D", "");
        if (telefone.length() < 10 || telefone.length() > 11) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um telefone com DDD");
        }
        // Rota pública: só e-mail e telefone vêm do cliente; id e data são sempre do servidor
        return contatoRepository.save(Contato.builder()
                .email(email)
                .telefone(telefone)
                .criadoEm(LocalDateTime.now())
                .build());
    }

    public List<Contato> listarTodos() {
        return contatoRepository.findAllByOrderByCriadoEmDesc();
    }
}
