package br.edu.datacolumn.back.analise;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AnaliseRepository extends JpaRepository<Analise, Long> {
    Optional<Analise> findFirstByHashArquivoOrderByCriadoEmDesc(String hashArquivo);
}
