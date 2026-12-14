package br.edu.datacolumn.back.analise;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/api/analises")
public class AnaliseController {

    private static final java.util.Set<String> TIPOS = java.util.Set.of("image/jpeg", "image/png");

    private final AnaliseService service;
    private final ObjectMapper mapper;

    public AnaliseController(AnaliseService service, ObjectMapper mapper) {
        this.service = service;
        this.mapper = mapper;
    }

    @PostMapping(consumes = "multipart/form-data")
    public Map<String, Object> enviar(@RequestParam("arquivo") MultipartFile arquivo) {
        if (arquivo.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "arquivo vazio");
        }
        if (!TIPOS.contains(arquivo.getContentType())) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "envie uma imagem JPEG ou PNG");
        }
        return paraResposta(service.analisar(arquivo));
    }

    @GetMapping("/{id}")
    public Map<String, Object> buscar(@PathVariable Long id) {
        return paraResposta(service.buscar(id));
    }

    private Map<String, Object> paraResposta(Analise a) {
        JsonNode vertebras = mapper.readTree(a.getPontosJson());
        boolean mostrar = a.isIdentidadeConsistente() && a.getPercentual() != null;
        java.util.LinkedHashMap<String, Object> r = new java.util.LinkedHashMap<>();
        r.put("id", a.getId());
        r.put("criado_em", a.getCriadoEm());
        r.put("nome_arquivo", a.getNomeArquivo());
        r.put("versao_modelo", a.getVersaoModelo());
        r.put("identidade_consistente", a.isIdentidadeConsistente());
        r.put("rotulo", mostrar ? "estimativa aproximada" : null);
        r.put("percentual_estimado", mostrar ? a.getPercentual() : null);
        r.put("grau_estimado", mostrar ? a.getGrau() : null);
        r.put("faixa_incerteza", mostrar && a.getFaixaMin() != null ? java.util.List.of(a.getFaixaMin(), a.getFaixaMax()) : null);
        r.put("motivo_codigo", mostrar ? null : a.getMotivoCodigo());
        r.put("vertebras", vertebras);
        r.put("aviso", AnaliseService.aviso());
        return r;
    }
}
