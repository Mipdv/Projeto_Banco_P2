package com.repository;

import com.infrastructure.entity.Contato;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ContatoRepository extends JpaRepository<Contato, Long> {

    List<Contato> findAllByOrderByCriadoEmDesc();
}
