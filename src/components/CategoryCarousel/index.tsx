import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PromoCard } from "@/components/cards/PromoCard/PromoCard";
import { HOME_CATEGORIES } from "./categories";

const arrowClass =
	"hidden sm:flex absolute top-1/2 -translate-y-1/2 z-30 rounded-full shadow-md bg-white w-10 h-10 items-center justify-center text-gray-600 hover:bg-gray-50 transition disabled:opacity-0 disabled:pointer-events-none";

/**
 * "Categorias" on the Home (it took the place of "Destaques"): one card per
 * category, sideways at every width — swipe on phones, arrows from tablets
 * up. Each card opens the Search page filtered by that category
 */
export const CategoryCarousel = () => {
	const trackRef = useRef<HTMLUListElement>(null);
	const [canGoBack, setCanGoBack] = useState(false);
	const [canGoForward, setCanGoForward] = useState(true);

	const updateArrows = useCallback(() => {
		const track = trackRef.current;
		if (!track) return;
		setCanGoBack(track.scrollLeft > 4);
		setCanGoForward(
			track.scrollLeft + track.clientWidth < track.scrollWidth - 4
		);
	}, []);

	useEffect(() => {
		updateArrows();
		window.addEventListener("resize", updateArrows);
		return () => {
			window.removeEventListener("resize", updateArrows);
		};
	}, [updateArrows]);

	// About one screen of cards per click
	const scrollBy = (direction: 1 | -1) => {
		const track = trackRef.current;
		if (!track) return;
		track.scrollBy({
			left: direction * track.clientWidth * 0.9,
			behavior: "smooth",
		});
	};

	return (
		<section
			aria-labelledby="categories-title"
			className="w-full flex flex-col py-8 px-4 sm:px-8 lg:px-12 xl:px-16 gap-5 max-w-9xl mx-auto"
		>
			<div className="flex w-full justify-between items-center gap-4 flex-col sm:flex-row">
				<h2
					id="categories-title"
					className="font-bold text-xl sm:text-2xl lg:text-3xl"
				>
					Categorias
				</h2>
				<Link
					to="/search"
					className="flex items-center gap-2 font-semibold text-primary-700 text-base sm:text-lg whitespace-nowrap hover:underline"
				>
					Ver todos os profissionais
					<ArrowRight size={18} />
				</Link>
			</div>

			<div className="relative">
				<button
					type="button"
					aria-label="Categorias anteriores"
					className={`${arrowClass} -left-3`}
					disabled={!canGoBack}
					onClick={() => {
						scrollBy(-1);
					}}
				>
					<ArrowLeft size={18} />
				</button>

				<ul
					ref={trackRef}
					onScroll={updateArrows}
					className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth [scrollbar-width:thin]"
				>
					{HOME_CATEGORIES.map((category) => (
						// Cards on screen: 1 and a half on phones (the cut one says
						// "swipe"), then 3, 4, and all 5 from laptops up
						<li
							key={category.key}
							className="flex-none snap-start w-[60%] sm:w-[calc((100%-2rem)/3)] md:w-[calc((100%-3rem)/4)] lg:w-[calc((100%-4rem)/5)]"
						>
							<Link
								to="/search"
								// The Search page reads whole options ({ value, label }); a
								// joined card (Duo + Trio) sends all of its categories
								search={{ categorias: [...category.categories] }}
								aria-label={`${category.categories.map((c) => c.label).join(" e ")}: ${category.title}`}
								className="block rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-500"
							>
								<PromoCard
									title={category.title}
									description={category.text}
									imgSrc={category.image}
								/>
							</Link>
						</li>
					))}
				</ul>

				<button
					type="button"
					aria-label="Próximas categorias"
					className={`${arrowClass} -right-3`}
					disabled={!canGoForward}
					onClick={() => {
						scrollBy(1);
					}}
				>
					<ArrowRight size={18} />
				</button>
			</div>
		</section>
	);
};
