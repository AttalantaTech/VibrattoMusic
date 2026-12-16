import { zodResolver } from "@hookform/resolvers/zod";
import type { CheckAvailabilityForm } from "../schemas/checkAvailability.schema";
import { checkAvailabilityValidationSchema } from "../schemas/checkAvailability.schema";
import { useForm } from "react-hook-form";
import { format } from "date-fns";
import { useEffect, useMemo } from "react";
import { toBR } from "@/utils";

export const useCheckAvailabilityForm = () => {
	const initialValues: CheckAvailabilityForm =
		useMemo<CheckAvailabilityForm>(() => {
			return {
				idTipoEvento: 0,
				local: "",
				descricao: "",
				dataEvento: format(toBR(new Date()), "yyyy-MM-dd"),
				// Optional
				horaInicio: "",
			};
		}, []);

	const form = useForm<CheckAvailabilityForm>({
		resolver: zodResolver(checkAvailabilityValidationSchema),
		defaultValues: initialValues,
	});

	useEffect(() => {
		form.reset(initialValues);
	}, [initialValues, form]);

	return {
		form,
	};
};
