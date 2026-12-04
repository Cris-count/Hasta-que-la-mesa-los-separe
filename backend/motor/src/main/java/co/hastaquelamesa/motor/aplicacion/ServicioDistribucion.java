package co.hastaquelamesa.motor.aplicacion;

import co.hastaquelamesa.motor.aplicacion.Respuesta.Cambio;
import co.hastaquelamesa.motor.aplicacion.Respuesta.OpcionDirecta;
import co.hastaquelamesa.motor.aplicacion.Respuesta.TipoCambio;
import co.hastaquelamesa.motor.aplicacion.Respuesta.UbicacionDirecta;
import co.hastaquelamesa.motor.busqueda.*;
import co.hastaquelamesa.motor.dominio.Configuracion;
import co.hastaquelamesa.motor.dominio.Invitado;
import co.hastaquelamesa.motor.problema.ConstructorProblema;
import co.hastaquelamesa.motor.problema.Hallazgo;
import co.hastaquelamesa.motor.problema.Problema;
import co.hastaquelamesa.motor.validacion.ValidadorSolucion;

import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Casos de uso del motor (Java puro, sin Spring):
 *  - resolver: distribución inicial.
 *  - reorganizar: incorpora cambios (invitados nuevos, restricciones nuevas,
 *    mesas nuevas) minimizando los movimientos de quienes ya tenían mesa.
 *  - validarSolucion: comprobación independiente de una distribución.
 */
public final class ServicioDistribucion {

    public ConstructorProblema.Resultado validarConfiguracion(Configuracion cfg) {
        return ConstructorProblema.construir(cfg);
    }

    public Respuesta resolver(Configuracion cfg, Opciones op, AtomicBoolean cancelar) {
        ConstructorProblema.Resultado cp = ConstructorProblema.construir(cfg);
        Respuesta previa = rechazoPrevio(cp, null);
        if (previa != null) return previa;
        Problema p = cp.problema();
        ResultadoBusqueda r = new MotorBacktracking(p, op, null, null, cancelar).buscar();
        Map<Integer, Integer> dist = r.haySolucion() ? aIds(p, r.mesaDe()) : null;
        return construirRespuesta(cfg, p, cp, r, dist, null, null, null, List.of(), false);
    }

    /** Versión académica (orden natural, primera solución) para comparar métricas. Sin traza. */
    public Respuesta resolverBasico(Configuracion cfg, long maxNodos) {
        return resolverBasico(cfg, new Opciones(false, false, false, 0, maxNodos, 0), null);
    }

    /**
     * Versión académica con traza: usa maxNodos, maxMilisegundos y maxEventos de {@code op}
     * (los demás campos no aplican a esta versión) y atiende la cancelación cooperativa.
     */
    public Respuesta resolverBasico(Configuracion cfg, Opciones op, AtomicBoolean cancelar) {
        ConstructorProblema.Resultado cp = ConstructorProblema.construir(cfg);
        Respuesta previa = rechazoPrevio(cp, null);
        if (previa != null) return previa;
        Problema p = cp.problema();
        long t0 = System.nanoTime();
        BacktrackingBasico b = new BacktrackingBasico(p, op.maxNodos(), op.maxMilisegundos(), op.maxEventos(), cancelar);
        int[] sol = b.resolver();
        Metricas m = new Metricas();
        m.llamadasRecursivas = b.nodos;
        m.opcionesEvaluadas = b.opciones;
        m.asignaciones = b.asignaciones;
        m.podasSinClasificar = b.podas;
        m.profundidadMaxima = b.profundidadMaxima;
        m.retrocesos = b.retrocesos;
        m.milisegundos = (System.nanoTime() - t0) / 1_000_000;
        m.soluciones = sol == null ? 0 : 1;
        EstadoBusqueda estado = sol != null ? EstadoBusqueda.SOLUCION_ENCONTRADA
                : b.cancelado ? EstadoBusqueda.CANCELADO
                : b.limiteAlcanzado ? EstadoBusqueda.LIMITE_SIN_SOLUCION : EstadoBusqueda.SIN_SOLUCION;
        ResultadoBusqueda r = new ResultadoBusqueda(estado, sol, sol == null ? -1 : 0, OrdenBusqueda.natural(p), m,
                b.eventos(), b.eventosTotales());
        Map<Integer, Integer> dist = sol == null ? null : aIds(p, sol);
        return construirRespuesta(cfg, p, cp, r, dist, null, null, null, List.of(), false);
    }

    public Respuesta reorganizar(Configuracion cfg, Map<Integer, Integer> anterior, Opciones op, AtomicBoolean cancelar) {
        ConstructorProblema.Resultado cp = ConstructorProblema.construir(cfg);
        Map<Integer, Integer> previa = anterior == null ? Map.of() : anterior;
        Respuesta rechazo = rechazoPrevio(cp, previa);
        if (rechazo != null) return rechazo;
        Problema p = cp.problema();

        // Distribución anterior restringida a los invitados que siguen presentes.
        Map<Integer, Integer> presentes = new LinkedHashMap<>();
        for (Invitado i : cfg.invitados()) if (previa.containsKey(i.id())) presentes.put(i.id(), previa.get(i.id()));
        ValidadorSolucion.Informe infAnterior = ValidadorSolucion.validar(cfg, presentes, false);

        int[] ant = new int[p.n];
        boolean[] ubicado = new boolean[p.n];
        Arrays.fill(ant, -1);
        for (int g = 0; g < p.n; g++) {
            Integer mesaId = presentes.get(p.idInvitado[g]);
            if (mesaId == null) continue;
            ubicado[g] = true;
            ant[g] = p.indiceMesa(mesaId); // -1 si esa mesa ya no existe: contará como movimiento
        }
        List<UbicacionDirecta> directa = analizarUbicacionDirecta(p, ant, ubicado);

        ResultadoBusqueda r = new MotorBacktracking(p, op, ant, ubicado, cancelar).buscar();
        Map<Integer, Integer> dist = r.haySolucion() ? aIds(p, r.mesaDe()) : null;
        return construirRespuesta(cfg, p, cp, r, dist, new LinkedHashMap<>(previa), infAnterior.valida(), infAnterior.violaciones(),
                directa, true);
    }

    public ValidadorSolucion.Informe validarSolucion(Configuracion cfg, Map<Integer, Integer> distribucion) {
        return ValidadorSolucion.validar(cfg, distribucion, true);
    }

    /**
     * Para cada invitado sin mesa previa: ¿en qué mesas podría sentarse SIN mover
     * a nadie? (los demás invitados nuevos se ignoran en este análisis).
     */
    static List<UbicacionDirecta> analizarUbicacionDirecta(Problema p, int[] ant, boolean[] ubicado) {
        int[] mesaDe = new int[p.n];
        int[] ocupacion = new int[p.m];
        int[] sinMesa = new int[p.miembros.length];
        Arrays.fill(mesaDe, -1);
        for (int g = 0; g < p.n; g++) {
            if (ubicado[g] && ant[g] >= 0) {
                mesaDe[g] = ant[g];
                ocupacion[ant[g]]++;
            } else sinMesa[p.componente[g]]++;
        }
        Restricciones r = new Restricciones(p);
        List<UbicacionDirecta> out = new ArrayList<>();
        for (int g = 0; g < p.n; g++) {
            if (ubicado[g]) continue;
            List<OpcionDirecta> mesas = new ArrayList<>();
            for (int t = 0; t < p.m; t++) {
                Rechazo x = r.esValida(g, t, mesaDe, ocupacion, sinMesa);
                mesas.add(new OpcionDirecta(p.idMesa[t], p.numeroMesa[t], x == null, x == null ? "Puesto disponible y sin conflictos" : x.detalle()));
            }
            out.add(new UbicacionDirecta(p.idInvitado[g], p.nombre[g], mesas));
        }
        return out;
    }

    private Respuesta rechazoPrevio(ConstructorProblema.Resultado cp, Map<Integer, Integer> anterior) {
        if (cp.hayErrores())
            return vacia(EstadoResultado.ENTRADA_INVALIDA, "La configuración tiene datos inválidos.", cp.hallazgos(), anterior);
        if (cp.esImposible())
            return vacia(EstadoResultado.SIN_SOLUCION, "Demostrado sin buscar: la configuración contiene contradicciones o le falta capacidad.", cp.hallazgos(), anterior);
        return null;
    }

    private static Respuesta vacia(EstadoResultado e, String msg, List<Hallazgo> h, Map<Integer, Integer> anterior) {
        return new Respuesta(e, msg, null, -1, false, List.of(), new Metricas(), List.of(), 0, false, h, null,
                anterior, null, List.of(), List.of(), List.of());
    }

    private static Map<Integer, Integer> aIds(Problema p, int[] mesaDe) {
        Map<Integer, Integer> d = new TreeMap<>();
        for (int g = 0; g < p.n; g++) d.put(p.idInvitado[g], p.idMesa[mesaDe[g]]);
        return d;
    }

    private Respuesta construirRespuesta(Configuracion cfg, Problema p, ConstructorProblema.Resultado cp, ResultadoBusqueda r,
                                         Map<Integer, Integer> dist, Map<Integer, Integer> anterior, Boolean anteriorValida,
                                         List<ValidadorSolucion.Violacion> violAnterior, List<UbicacionDirecta> directa,
                                         boolean reorganizacion) {
        ValidadorSolucion.Informe val = dist == null ? null : ValidadorSolucion.validar(cfg, dist, true);
        EstadoResultado estado = switch (r.estado()) {
            case SOLUCION_ENCONTRADA -> EstadoResultado.SOLUCION_ENCONTRADA;
            case OPTIMO_DEMOSTRADO -> EstadoResultado.OPTIMO_DEMOSTRADO;
            case SOLUCION_SIN_OPTIMALIDAD -> EstadoResultado.SOLUCION_SIN_OPTIMALIDAD;
            case SIN_SOLUCION -> EstadoResultado.SIN_SOLUCION;
            case LIMITE_SIN_SOLUCION -> EstadoResultado.LIMITE_SIN_SOLUCION;
            case CANCELADO -> EstadoResultado.CANCELADO;
        };
        String mensaje = switch (estado) {
            case SOLUCION_ENCONTRADA -> "Se encontró una distribución válida.";
            case OPTIMO_DEMOSTRADO -> reorganizacion
                    ? "Distribución válida con el mínimo de movimientos demostrado: " + r.costo() + "."
                    : "Distribución válida; la búsqueda terminó por completo.";
            case SOLUCION_SIN_OPTIMALIDAD -> "Distribución válida con " + r.costo() + " movimiento(s); el límite impidió demostrar que es la mínima.";
            case SIN_SOLUCION -> "La búsqueda recorrió todo el árbol podado: no existe una distribución que cumpla todas las restricciones.";
            case LIMITE_SIN_SOLUCION -> "Se alcanzó el límite de ejecución sin encontrar solución. No está demostrado que no exista.";
            case CANCELADO -> "Búsqueda cancelada.";
            default -> "";
        };
        if (val != null && !val.valida()) {
            estado = EstadoResultado.ERROR_INTERNO;
            mensaje = "La validación independiente rechazó la solución del motor. No se confirma.";
        }
        List<Integer> orden = new ArrayList<>();
        for (int g : r.orden()) orden.add(p.idInvitado[g]);

        List<Cambio> cambios = new ArrayList<>();
        if (anterior != null) {
            Map<Integer, String> nombres = new HashMap<>();
            cfg.invitados().forEach(i -> nombres.put(i.id(), i.nombre()));
            for (Invitado i : cfg.invitados()) {
                Integer antes = anterior.get(i.id());
                Integer despues = dist == null ? null : dist.get(i.id());
                TipoCambio tipo = antes == null ? TipoCambio.NUEVO : Objects.equals(antes, despues) ? TipoCambio.PERMANECE : TipoCambio.CAMBIA;
                if (dist == null && antes != null) tipo = TipoCambio.PERMANECE;
                cambios.add(new Cambio(i.id(), i.nombre(), antes, despues, tipo));
            }
            for (Map.Entry<Integer, Integer> e : anterior.entrySet())
                if (!nombres.containsKey(e.getKey())) cambios.add(new Cambio(e.getKey(), "#" + e.getKey(), e.getValue(), null, TipoCambio.RETIRADO));
        }
        boolean optimo = estado == EstadoResultado.OPTIMO_DEMOSTRADO;
        return new Respuesta(estado, mensaje, dist, reorganizacion ? r.costo() : -1, optimo, orden, r.metricas(), r.eventos(),
                r.eventosTotales(), r.trazaTruncada(), cp.hallazgos(), val, anterior, anteriorValida,
                violAnterior == null ? List.of() : violAnterior, directa, cambios);
    }
}
