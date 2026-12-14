import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { HOME_BANNERS, type HomeBanner } from "./banners";

const AUTOPLAY_DELAY_MS = 6000;

const arrowClass =
	"hidden md:flex absolute top-1/2 -translate-y-1/2 z-10 rounded-full shadow-md bg-white/80 hover:bg-white w-10 h-10 items-center justify-center text-gray-700 transition";

const prefersReducedMotion = (): boolean =>
	typeof window !== "undefined" &&
	typeof window.matchMedia === "function" &&
	window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The art itself: square below 768px, wide from there up. The box keeps the
 * art's proportion, so the text drawn in it is never cut
 */
const BannerPicture = ({
	banner,
	eager,
}: {
	banner: HomeBanner;
	eager: boolean;
}) => (
	<picture>
		<source media="(min-width: 768px)" srcSet={banner.desktop} />
		<img
			src={banner.mobile}
			alt={banner.alt}
			loading={eager ? "eager" : "lazy"}
			className="block w-full aspect-square md:aspect-[18/5] object-cover"
		/>
	</picture>
);

/**
 * Home banners (meeting with Felipe, 10/12): one for hirers, one for
 * professionals. Visitors click anywhere on the image to sign up, with the
 * role already ticked; logged-in users see them without a link
 */
export const HomeBanners = ({ isLoggedIn }: { isLoggedIn: boolean }) => {
	const plugins = useMemo(
		() =>
			prefersReducedMotion()
				? []
				: [
						Autoplay({
							delay: AUTOPLAY_DELAY_MS,
							stopOnMouseEnter: true,
							stopOnInteraction: false,
						}),
					],
		[]
	);
	const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true }, plugins);
	const [selected, setSelected] = useState(0);

	const onSelect = useCallback(() => {
		if (emblaApi) setSelected(emblaApi.selectedScrollSnap());
	}, [emblaApi]);

	useEffect(() => {
		if (!emblaApi) return;
		onSelect();
		emblaApi.on("select", onSelect);
		return () => {
			emblaApi.off("select", onSelect);
		};
	}, [emblaApi, onSelect]);

	return (
		<section
			aria-roledescription="carrossel"
			aria-label="Destaques da Vibratto"
			className="relative w-full overflow-hidden xl:rounded-lg"
		>
			<div ref={emblaRef} className="overflow-hidden">
				<div className="flex">
					{HOME_BANNERS.map((banner, index) => (
						<div
							key={banner.audience}
							role="group"
							aria-roledescription="slide"
							aria-label={`${index + 1} de ${HOME_BANNERS.length}`}
							className="flex-[0_0_100%] min-w-0"
						>
							{isLoggedIn ? (
								<BannerPicture banner={banner} eager={index === 0} />
							) : (
								<Link
									to="/welcome"
									search={{ tipo: banner.audience }}
									className="block focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
								>
									<BannerPicture banner={banner} eager={index === 0} />
								</Link>
							)}
						</div>
					))}
				</div>
			</div>

			<button
				type="button"
				aria-label="Banner anterior"
				className={`${arrowClass} left-3`}
				onClick={() => emblaApi?.scrollPrev()}
			>
				<ArrowLeft size={18} />
			</button>
			<button
				type="button"
				aria-label="Próximo banner"
				className={`${arrowClass} right-3`}
				onClick={() => emblaApi?.scrollNext()}
			>
				<ArrowRight size={18} />
			</button>

			<div className="absolute bottom-2 md:bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
				{HOME_BANNERS.map((banner, index) => (
					<button
						key={banner.audience}
						type="button"
						aria-label={`Ir para o banner ${index + 1}`}
						aria-current={selected === index}
						className={`h-2.5 rounded-full transition-all ${
							selected === index ? "w-6 bg-white" : "w-2.5 bg-white/50"
						}`}
						onClick={() => emblaApi?.scrollTo(index)}
					/>
				))}
			</div>
		</section>
	);
};
