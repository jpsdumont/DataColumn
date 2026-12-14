package br.edu.datacolumn.back.analise;

import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class AnaliseService {

    private static final String AVISO = "Esta análise foi gerada por inteligência artificial como triagem de apoio e não substitui o laudo de um radiologista nem a consulta com um médico.";

    private final RestClient aiClient;
    private final AnaliseRepository repository;
    private final ObjectMapper mapper;

    public AnaliseService(RestClient aiRestClient, AnaliseRepository repository, ObjectMapper mapper) {
        this.aiClient = aiRestClient;
        this.repository = repository;
        this.mapper = mapper;
    }

    public Analise analisar(MultipartFile arquivo) {
        byte[] dados;
        try {
            dados = arquivo.getBytes();
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "não foi possível ler o arquivo");
        }
        String nome = arquivo.getOriginalFilename() == null ? "imagem" : arquivo.getOriginalFilename();

        MultiValueMap<String, Object> corpo = new LinkedMultiValueMap<>();
        corpo.add("arquivo", new ByteArrayResource(dados) {
            @Override
            public String getFilename() {
                return nome;
            }
        });

        JsonNode resposta;
        try {
            resposta = aiClient.post()
                    .uri("/predict")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(corpo)
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "serviço de IA indisponível ou recusou a imagem");
        }
        if (resposta == null) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "resposta vazia do serviço de IA");
        }

        JsonNode pct = resposta.get("percentual_estimado");
        JsonNode grau = resposta.get("grau_estimado");
        Double percentual = pct == null || pct.isNull() ? null : pct.asDouble();
        String grauTexto = grau == null || grau.isNull() ? null : grau.asString();

        Analise analise = new Analise(
                nome,
                sha256(dados),
                resposta.get("vertebras").toString(),
                percentual,
                grauTexto,
                resposta.get("identidade_consistente").asBoolean(),
                resposta.get("versao_modelo").asString());
        JsonNode faixa = resposta.get("faixa_incerteza");
        if (faixa != null && faixa.isArray() && faixa.size() == 2) {
            analise.definirFaixa(faixa.get(0).asDouble(), faixa.get(1).asDouble());
        }
        JsonNode motivo = resposta.get("motivo_codigo");
        Analise salva = repository.save(analise);
        if (motivo != null && !motivo.isNull()) {
            salva.definirMotivoCodigo(motivo.asString());
        }
        return salva;
    }

    public Analise buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "análise não encontrada"));
    }

    static String sha256(byte[] dados) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(dados));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    public static String aviso() {
        return AVISO;
    }
}
