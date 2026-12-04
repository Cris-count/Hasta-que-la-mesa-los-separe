package co.hastaquelamesa.api;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.nio.charset.StandardCharsets;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
class ApiTest {
    @Autowired
    WebApplicationContext contexto;
    MockMvc mvc;

    @BeforeEach
    void preparar() {
        mvc = MockMvcBuilders.webAppContextSetup(contexto).build();
    }

    private static String boda() throws Exception {
        return new ClassPathResource("boda-inicial.json").getContentAsString(StandardCharsets.UTF_8);
    }

    @Test
    void health() throws Exception {
        mvc.perform(get("/api/health")).andExpect(status().isOk()).andExpect(jsonPath("$.estado").value("ok"));
    }

    @Test
    void resuelveLaBodaInicial() throws Exception {
        mvc.perform(post("/api/seating/solve").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"configuracion\":" + boda() + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("SOLUCION_ENCONTRADA"))
                .andExpect(jsonPath("$.validacion.valida").value(true))
                .andExpect(jsonPath("$.distribucion['39']").exists())
                .andExpect(jsonPath("$.metricas.llamadasRecursivas").isNumber());
    }

    @Test
    void reorganizaConUnInvitadoNuevo() throws Exception {
        String cfg = "{\"invitados\":[{\"id\":1,\"nombre\":\"Ana\",\"esMenor\":false},{\"id\":2,\"nombre\":\"Roberto\",\"esMenor\":false},{\"id\":3,\"nombre\":\"Cristina\",\"esMenor\":false}],"
                + "\"mesas\":[{\"id\":10,\"numero\":1,\"capacidad\":2,\"zona\":\"CENTRO\",\"vecinas\":[]},{\"id\":20,\"numero\":2,\"capacidad\":1,\"zona\":\"CENTRO\",\"vecinas\":[]}],"
                + "\"conflictos\":[{\"a\":3,\"b\":1,\"gravedad\":\"NORMAL\",\"motivo\":\"prueba\"}],\"uniones\":[],\"reglasUbicacion\":[]}";
        mvc.perform(post("/api/seating/reorganize").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"configuracion\":" + cfg + ",\"distribucionAnterior\":{\"1\":10,\"2\":20}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("OPTIMO_DEMOSTRADO"))
                .andExpect(jsonPath("$.movimientos").value(1))
                .andExpect(jsonPath("$.optimalidadDemostrada").value(true));
    }

    /** Caso pequeño como los de «Crea tu propio caso»: las dos estrategias, mismo problema, con traza. */
    @Test
    void casoPersonalizadoConAmbasEstrategias() throws Exception {
        String cfg = "{\"invitados\":[{\"id\":7,\"nombre\":\"Ana\",\"esMenor\":false},{\"id\":3,\"nombre\":\"Beto\",\"esMenor\":false},{\"id\":9,\"nombre\":\"Ceci\",\"esMenor\":false},{\"id\":1,\"nombre\":\"Dani\",\"esMenor\":false}],"
                + "\"mesas\":[{\"id\":1,\"numero\":1,\"capacidad\":2,\"zona\":\"CENTRO\",\"vecinas\":[]},{\"id\":2,\"numero\":2,\"capacidad\":2,\"zona\":\"CENTRO\",\"vecinas\":[]}],"
                + "\"conflictos\":[{\"a\":7,\"b\":3,\"gravedad\":\"NORMAL\",\"motivo\":\"prueba\"}],"
                + "\"uniones\":[{\"a\":9,\"b\":1,\"tipo\":\"PAREJA\",\"motivo\":\"pareja\"}],\"reglasUbicacion\":[]}";
        mvc.perform(post("/api/seating/solve").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"configuracion\":" + cfg + ",\"estrategia\":\"BASICO\",\"limites\":{\"maxEventos\":20000}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("SIN_SOLUCION"))
                .andExpect(jsonPath("$.metricas.llamadasRecursivas").value(9))
                .andExpect(jsonPath("$.metricas.retrocesos").value(8))
                .andExpect(jsonPath("$.ordenBusqueda[0]").value(7))
                .andExpect(jsonPath("$.trazaTruncada").value(false))
                .andExpect(jsonPath("$.eventos[?(@.tipo == 'PODA')].restriccion").isNotEmpty())
                .andExpect(jsonPath("$.eventos[?(@.tipo == 'DESHACER_ASIGNACION')]").isNotEmpty());
        mvc.perform(post("/api/seating/solve").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"configuracion\":" + cfg + ",\"estrategia\":\"OPTIMIZADO\",\"limites\":{\"maxEventos\":20000}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("SIN_SOLUCION"))
                .andExpect(jsonPath("$.metricas.llamadasRecursivas").value(7))
                .andExpect(jsonPath("$.trazaTruncada").value(false));
    }

    @Test
    void jsonInvalidoDevuelve400() throws Exception {
        mvc.perform(post("/api/seating/solve").contentType(MediaType.APPLICATION_JSON).content("{nope"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.estado").value("ENTRADA_INVALIDA"));
    }

    @Test
    void rutaInexistenteDevuelve404YMetodoNoAdmitido405() throws Exception {
        mvc.perform(get("/api/no-existe"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.estado").value("NO_ENCONTRADO"));
        mvc.perform(get("/api/seating/solve"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.estado").value("ENTRADA_INVALIDA"));
    }

    @Test
    void trabajoAsincronoTermina() throws Exception {
        String id = com.jayway.jsonpath.JsonPath.read(mvc.perform(post("/api/seating/jobs").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tipo\":\"RESOLVER\",\"configuracion\":" + boda() + "}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(), "$.id");
        for (int i = 0; i < 50; i++) {
            String body = mvc.perform(get("/api/seating/jobs/" + id)).andReturn().getResponse().getContentAsString();
            if (body.contains("\"terminado\":true")) {
                mvc.perform(get("/api/seating/jobs/" + id)).andExpect(jsonPath("$.respuesta.estado").value("SOLUCION_ENCONTRADA"));
                return;
            }
            Thread.sleep(100);
        }
        throw new AssertionError("El trabajo no terminó");
    }
}
