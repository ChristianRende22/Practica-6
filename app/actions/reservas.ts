"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

// Esquema de validación para el formulario de reserva.
// servivioId llega como string desde select y se convierte a número con z.coerce

const EsquemaReserva = z.object({
    nombre: z.string().min(1, "El nombre es obligatorio."),
    correo: z.string().email("El correo no es válido."),
    fecha: z.string().min(1, "La fecha es obligatoria."),
    servicioId: z.coerce.number({message: "Debe seleccionar un servicio."}),
});

// Crea una nueva reserva asociada un servicio exitente
// La fecha se convierte a Date antes de guardar en la base de datos
export async function crearReserva(_estadoPrevio: any, formData: FormData) {
    const campos = EsquemaReserva.safeParse({
        nombre: formData.get("nombre"),
        correo: formData.get("correo"),
        fecha: formData.get("fecha"),
        servicioId: formData.get("servicioId"),
    });

    if (!campos.success) {
        return {
            errores: campos.error.flatten().fieldErrors,
            mensaje: "Error de validación.",
        };
    }

    // ### VALIDACION 1: DISPONIBILIDAD (INICIO) ###
    // Verifica si existe conflicto en el mismo servicio y horario
    // considerando la duracion del servicio.

    const fechaReserva = new Date(campos.data.fecha);
    if (Number.isNaN(fechaReserva.getTime())) {
        return {
            errores: { fecha: ["La fecha no es válida."] },
            mensaje: "Error de validación.",
        };
    }

    const servicio = await prisma.servicio.findUnique({
        where: { id: campos.data.servicioId },
        select: { duracion: true },
    });

    if (!servicio) {
        return {
            errores: { servicioId: ["El servicio seleccionado no existe."] },
            mensaje: "Error de validación.",
        };
    }

    const inicioNueva = fechaReserva;
    const finNueva = new Date(inicioNueva.getTime() + servicio.duracion * 60 * 1000);

    // Solo buscamos candidatas del mismo servicio en una ventana cercana.
    const ventanaInicio = new Date(inicioNueva.getTime() - servicio.duracion * 60 * 1000);
    const candidatas = await prisma.reserva.findMany({
        where: {
            servicioId: campos.data.servicioId,
            fecha: {
                gte: ventanaInicio,
                lt: finNueva,
            },
        },
        select: { fecha: true },
    });

    const hayConflicto = candidatas.some((reserva) => {
        const inicioExistente = new Date(reserva.fecha);
        const finExistente = new Date(
            inicioExistente.getTime() + servicio.duracion * 60 * 1000
        );
        return inicioNueva < finExistente && inicioExistente < finNueva;
    });

    if (hayConflicto) {
        return {
            errores: {
                fecha: [
                    "Ese horario ya está ocupado para este servicio. Elige otra hora.",
                ],
            },
            mensaje: "Conflicto de horario.",
        };
    }
    // ### VALIDACION 1: DISPONIBILIDAD (FIN) ###

    await prisma.reserva.create({
        data: {
            nombre: campos.data.nombre,
            correo: campos.data.correo,
            fecha: fechaReserva,
            servicioId: campos.data.servicioId,
        },
    });

    revalidatePath("/reservas");
    redirect("/reservas");
}

// Elimina una reserva por ID
// Retorna un objeto de resultado para que el componente pueda mostrar un error si falla.
export async function eliminarReserva(id: number) {
    try {
        await prisma.reserva.delete({ where: { id } });
        revalidatePath("/reservas");
        return { exito: true };
    } catch {
        return { exito: false, mensaje: "No se pudo eliminar la reserva." };
    }
}

// ### EJERCICIO 2: CANCELACIÓN ###
// En lugar de eliminar, cambia el estado a "cancelada" mediante un update.
export async function cancelarReserva(id: number) {
    try {
        await prisma.reserva.update({
            where: { id },
            data: { estado: "cancelada" },
        });
        revalidatePath("/reservas");
        return { exito: true };
    } catch {
        return { exito: false, mensaje: "No se pudo cancelar la reserva." };
    }
}

// ### EJERCICIO 4: CONFIRMACIÓN ###
// Cambia el estado de "pendiente" a "confirmada".
export async function confirmarReserva(id: number) {
    try {
        await prisma.reserva.update({
            where: { id },
            data: { estado: "confirmada" },
        });
        revalidatePath("/reservas");
        return { exito: true };
    } catch {
        return { exito: false, mensaje: "No se pudo confirmar la reserva." };
    }
}

