import { TabNavigation } from "../../components/ui/TabNavigation/TabNavigation";
import { ImprovedSettingsTab } from "../../components/BandProfile/Settings/ImprovedSettingsTab";
import { MainLayout } from "../../components/layout/MainLayout/MainLayout";
import { AgendaTab } from "../../components/BandProfile/Agenda/AgendaTab";
import { FavoritesTab } from "../../components/BandProfile/Favorites/FavoritesTab";
import { OnboardingProvider } from "../../contexts/OnboardingContext";
import { useTabWithUrl } from "../../hooks/useTabWithUrl";
import { MyHiresTab } from "../../components/BandProfile/Hires/MyHiresTab";
import MessagesTab from "../../components/BandProfile/Messages";
import { ProposalsTab } from "../../components/BandProfile/Proposals/ProposalsTab";
import { ContractModelsTab } from "@/features/ContractModels/components/ContractModelsTab";
import { SalesTab } from "../../components/BandProfile/Sales/SalesTab";
import { EventsTab } from "../../components/BandProfile/MyShows/EventsTab";
import { ProfileTab } from "@/components/BandProfile/Account/ProfileTab";
import { useOnboardingData } from "@/hooks/useOnboarding";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button/Button";
import { OnboardingsPedingModal } from "@/components/BandProfile/Account/OnboardingsPedingModal";
import { useState } from "react";
import { useMusicalProductStore } from "@/store/musicalProduct/useMusicalProductStore";
import { ChecklistSection } from "@/components/BandProfile/Checklist/ChecklistSection";
import { CHECKLIST_TABS } from "@/components/BandProfile/Checklist/checklistTabs";
import { BandRegistrationProvider } from "@/contexts/BandRegistrationContext";
import { BandRatingsTab } from "@/features/EventRating/BandRatingsTab";
import { useEventsToRate } from "@/hooks/useEventsToRate";

export const BandProfile = () => {
	// Use URL-synced tab state
	// Any menu click (even Eventos itself) closes the open event
	const [activeMainTab, setActiveMainTab] = useTabWithUrl(
		"/band/me",
		"messages",
		"tab",
		["evento"]
	);

	const [openOnboardingsPending, setOpenOnboardingsPending] =
		useState<boolean>(false);

	const { activeProduct } = useMusicalProductStore();

	const { data: onboardingData } = useOnboardingData();

	// Finished hirings waiting for a rating: counted on "Contratações"
	const toRate = useEventsToRate();
	const hiresBadge = toRate.length > 0 ? toRate.length : undefined;

	// Get the active product ID for child components
	const activeProductId = activeProduct?.id ? activeProduct.id : undefined;

	const mainTabs = activeProduct
		? [
				//Musical Product
				{ label: "Conta", value: "account" },
				{ label: "Mensagens", value: "messages" },
				{ label: "Agenda", value: "bookings" },
				{
					// "sales" stays: the e-mails from the back link to tab=sales
					label: "Meus shows",
					value: "sales",
					subTabs: [
						{ label: "Vendas", value: "sales" },
						{ label: "Eventos", value: "events" },
						// Was a menu of its own; its two parts are tabs inside it
						{
							label: "Checklist",
							value: "checklist",
							subTabs: CHECKLIST_TABS,
							isDemo: true,
						},
						{ label: "Avaliações", value: "ratings", isDemo: true },
						{ label: "Modelos de Contratos", value: "contracts", isDemo: true },
					],
				},
				{ label: "Contratações", value: "hires", badgeCount: hiresBadge },
				{ label: "Ajustes", value: "settings" },
			]
		: [
				// Contractor
				{ label: "Mensagens", value: "messages" },
				{ label: "Contratações", value: "hires", badgeCount: hiresBadge },
				{ label: "Favoritos", value: "favorites" },
				{ label: "Ajustes", value: "settings" },
			]; // Function to render content based on active tab

	const renderTabContent = () => {
		switch (activeMainTab) {
			case "bookings":
				return <AgendaTab />;
			case "settings":
				return (
					<OnboardingProvider>
						<ImprovedSettingsTab />
					</OnboardingProvider>
				);
			case "messages":
				return <MessagesTab />;
			case "sales":
				return (
					<div className="flex flex-col w-full h-full gap-6">
						<SalesTab />
					</div>
				);
			case "hires":
				return <MyHiresTab />;
			case "proposals":
				return <ProposalsTab productId={activeProductId} />;
			case "events":
				return <EventsTab />;
			case "contracts":
				return <ContractModelsTab />;
			case "ratings":
				return <BandRatingsTab />;
			case "checklist":
			case "checklist-pdf":
				return (
					<ChecklistSection
						currentTab={activeMainTab}
						onChange={setActiveMainTab}
					/>
				);
			case "favorites":
				return <FavoritesTab />;
			case "account":
			default:
				return (
					<OnboardingProvider>
						<BandRegistrationProvider>
							<ProfileTab />
						</BandRegistrationProvider>
					</OnboardingProvider>
				);
		}
	};
	return (
		<MainLayout>
			{/** Pending onboardings warning */}
			{onboardingData && onboardingData?.length > 0 ? (
				// Phones: one compact row (it took ~240px on top of every logged page)
				<div className="flex justify-center px-4 py-3 sm:px-0 sm:py-10">
					<div className="flex w-full sm:w-auto items-center gap-3 sm:gap-4 bg-yellow-50 border-2 rounded-md p-3 sm:p-4">
						<TriangleAlert
							fill="#fde047"
							className="h-5 w-5 sm:h-8 sm:w-8 shrink-0"
						/>
						<span className="block min-w-0 flex-1 text-sm sm:text-base">
							Você possui{" "}
							<strong>
								{onboardingData.length}{" "}
								{onboardingData.length === 1
									? "perfil pendente"
									: "perfis pendentes"}
							</strong>
							.
							<span className="hidden sm:inline">
								{" "}
								Clique no botão para visualizar{" "}
								{onboardingData.length === 1 ? "este perfil" : "estes perfis"} e
								prosseguir com o cadastro.
							</span>
						</span>

						<Button
							className="shrink-0 sm:min-w-[140px]"
							size="sm"
							variant="primary"
							onClick={() => {
								setOpenOnboardingsPending(true);
							}}
						>
							<span className="sm:hidden">Ver</span>
							<span className="hidden sm:inline">Perfis Pendentes</span>
						</Button>
					</div>
				</div>
			) : null}

			{/* Tab Navigation - specific to band profile */}
			<div className="w-full h-16 sm:h-18 border-b border-gray-100 overflow-visible scrollbar-hide flex items-center">
				<TabNavigation
					currentTab={activeMainTab}
					tabs={mainTabs}
					onChange={setActiveMainTab}
					variant="underline"
				/>
			</div>

			<main className="flex flex-col w-full h-fit items-start justify-start p-4 sm:p-6 lg:p-8 xl:p-10">
				<div className="flex flex-col lg:flex-row w-full items-start gap-4 lg:gap-8 justify-start lg:justify-center max-w-9xl mx-auto">
					{/* Content */}
					{renderTabContent()}
				</div>
			</main>

			<OnboardingsPedingModal
				isOpen={openOnboardingsPending}
				setIsOpen={setOpenOnboardingsPending}
				onboardingsPedingTable={{ data: onboardingData ?? [] }}
			/>
		</MainLayout>
	);
};
