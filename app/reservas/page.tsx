// ### EJERCICIO 3: FILTRADO POR ESTADO ###
// Server Component que lee searchParams para filtrar reservas por estado.
// Ejemplo: /reservas?estado=pendiente
// Si no hay parámetro, muestra todas las reservas.
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { BotonEliminarReserva } from "./boton-eliminar";
import { BotonCancelarReserva } from "./boton-cancelar";
import { BotonConfirmarReserva } from "./boton-confirmar";
import { tarjeta } from "@/app/lib/estilos";

type ReservaListItem = {
    id: number;
    nombre: string;
    correo: string;
    fecha: Date;
    estado: string;
    servicio: {
        nombre: string;
    };
};

const etiquetaEstado: Record<string, string> = {
    pendiente: "bg-yellow-50 text-yellow-700 border-yellow-200",
    confirmada: "bg-green-50 text-green-700 border-green-200",
    cancelada: "bg-gray-100 text-gray-500 border-gray-200",
};

const ESTADOS = ["todas", "pendiente", "confirmada", "cancelada"];

export default async function PaginaReservas({
    searchParams,
}: {
    searchParams: Promise<{ estado?: string }>;
}) {
    // Se extrae el estado del query param; si no existe o no es válido, se usa undefined (sin filtro)
    const { estado } = await searchParams;
    const estadoFiltro = estado && estado !== "todas" ? estado : undefined;

    const reservas: ReservaListItem[] = await prisma.reserva.findMany({
        where: estadoFiltro ? { estado: estadoFiltro } : undefined,
        orderBy: { fecha: "asc" },
        include: { servicio: true },
    });

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-xl font-semibold">Reservas</h1>
                <Link
                    href="/reservas/nueva"
                    className="bg-black text-white px-4 py-2 rounded text-sm hover:bg-gray-800 transition-colors"
                >
                    Nueva reserva
                </Link>
            </div>

            {/* ### EJERCICIO 3: FILTROS DE ESTADO ### */}
            {/* Links que modifican el searchParam ?estado= en la URL */}
            <div className="flex gap-2 mb-5">
                {ESTADOS.map((e) => {
                    const activo = (estado ?? "todas") === e;
                    return (
                        <Link
                            key={e}
                            href={e === "todas" ? "/reservas" : `/reservas?estado=${e}`}
                            className={`text-xs px-3 py-1 rounded border transition-colors ${
                                activo
                                    ? "bg-black text-white border-black"
                                    : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"
                            }`}
                        >
                            {e.charAt(0).toUpperCase() + e.slice(1)}
                        </Link>
                    );
                })}
            </div>

            {reservas.length === 0 ? (
                <p className="text-sm text-gray-400">No hay reservas registradas.</p>
            ) : (
                <ul className="space-y-3">
                    {reservas.map((reserva) => (
                        <li
                            key={reserva.id}
                            className={`${tarjeta} flex items-start justify-between`}
                        >
                            <div>
                                <p className="font-medium text-sm">{reserva.nombre}</p>
                                <p className="text-xs text-gray-400 mt-0.5">{reserva.correo}</p>
                                <p className="text-xs text-gray-500 mt-1">
                                    {reserva.servicio.nombre} —{" "}
                                    {new Date(reserva.fecha).toLocaleString("es-SV")}
                                </p>
                                <span
                                    className={`inline-block mt-2 text-xs px-2 py-0.5 rounded border ${
                                        etiquetaEstado[reserva.estado] ?? etiquetaEstado.pendiente
                                    }`}
                                >
                                    {reserva.estado}
                                </span>
                            </div>

                            {/* ### EJERCICIOS 2 y 4: BOTONES DE ACCIÓN ### */}
                            {/* Solo se muestran Confirmar/Cancelar si la reserva está pendiente */}
                            <div className="flex flex-col gap-1 shrink-0 ml-4 items-end">
                                {reserva.estado === "pendiente" && (
                                    <>
                                        <BotonConfirmarReserva id={reserva.id} />
                                        <BotonCancelarReserva id={reserva.id} />
                                    </>
                                )}
                                <BotonEliminarReserva id={reserva.id} />
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
