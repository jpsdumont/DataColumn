package br.edu.datacolumn.back.analise;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.time.Instant;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

/**
 * Resultado de uma triagem: medidas do deslizamento e aviso de identidade dos cantos.
 * Não guarda dados identificáveis do paciente (nome, sexo, idade).
 */
@Entity
@Table(name = "analise")
@EntityListeners(AuditingEntityListener.class)
public class Analise {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "criado_em", nullable = false, updatable = false)
    @CreatedDate
    private Instant criadoEm;

    @Column(name = "nome_arquivo", nullable = false, length = 255)
    private String nomeArquivo;

    /** SHA-256 da imagem enviada, para identificar duplicatas sem guardar a imagem. */
    @Column(name = "hash_arquivo", nullable = false, length = 64)
    private String hashArquivo;

    /** Pontos previstos (4 cantos de L5 e S1) em JSON, em pixels da imagem enviada. */
    @Column(name = "pontos_json", nullable = false, columnDefinition = "TEXT")
    private String pontosJson;

    /** Percentual de deslizamento. Nulo quando L5 ou S1 não foram encontrados. */
    @Column(name = "percentual")
    private Double percentual;

    /** Grau de Meyerding (I a V). Nulo quando o percentual não foi calculado. */
    @Column(name = "grau", length = 3)
    private String grau;

    /** Limite inferior da faixa de incerteza do percentual (5%). Nulo quando não exibido. */
    @Column(name = "faixa_min")
    private Double faixaMin;

    /** Limite superior da faixa de incerteza do percentual (95%). Nulo quando não exibido. */
    @Column(name = "faixa_max")
    private Double faixaMax;

    /** Falso quando a identidade dos cantos é incerta e o percentual não deve ser exibido. */
    @Column(name = "identidade_consistente", nullable = false)
    private boolean identidadeConsistente;

    @Column(name = "versao_modelo", nullable = false, length = 64)
    private String versaoModelo;

    /** Código do motivo de não exibir o percentual. Não é gravado: vale só para a resposta do envio. */
    @Transient
    private String motivoCodigo;

    protected Analise() {
    }

    public Analise(String nomeArquivo, String hashArquivo, String pontosJson, Double percentual,
                   String grau, boolean identidadeConsistente, String versaoModelo) {
        this.nomeArquivo = nomeArquivo;
        this.hashArquivo = hashArquivo;
        this.pontosJson = pontosJson;
        this.percentual = percentual;
        this.grau = grau;
        this.identidadeConsistente = identidadeConsistente;
        this.versaoModelo = versaoModelo;
    }

    public void definirFaixa(Double minimo, Double maximo) {
        this.faixaMin = minimo;
        this.faixaMax = maximo;
    }

    public void definirMotivoCodigo(String motivoCodigo) { this.motivoCodigo = motivoCodigo; }
    public String getMotivoCodigo() { return motivoCodigo; }

    public Double getFaixaMin() { return faixaMin; }
    public Double getFaixaMax() { return faixaMax; }

    public Long getId() { return id; }
    public Instant getCriadoEm() { return criadoEm; }
    public String getNomeArquivo() { return nomeArquivo; }
    public String getHashArquivo() { return hashArquivo; }
    public String getPontosJson() { return pontosJson; }
    public Double getPercentual() { return percentual; }
    public String getGrau() { return grau; }
    public boolean isIdentidadeConsistente() { return identidadeConsistente; }
    public String getVersaoModelo() { return versaoModelo; }
}
