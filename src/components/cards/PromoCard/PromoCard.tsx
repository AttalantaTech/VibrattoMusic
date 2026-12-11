import { LazyImage } from "../../ui/LazyImage/LazyImage";

interface PromoCardProps {
	title: string;
	description: string;
	imgSrc?: string;
}

/**
 * Image card with the text over the bottom (Home "Categorias"). It follows
 * the width it is given, keeping the 3:4 of the images, so the carousel
 * decides how many fit on screen
 */
export const PromoCard = ({ description, title, imgSrc }: PromoCardProps) => {
	return (
		<div className="relative aspect-[3/4] shadow-md rounded-xl overflow-hidden group">
			{/* Zoom on a wrapper: LazyImage gives its className to the <img> as
			    well, and a transition there would replace its fade-in */}
			<div className="h-full transition-transform duration-300 group-hover:scale-105">
				<LazyImage
					alt={title}
					className="w-full h-full object-cover"
					src={imgSrc}
					aspectRatio="portrait"
				/>
			</div>

			{/* Gradient overlay */}
			<div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10" />

			<div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4 text-white z-20">
				<h3 className="text-sm sm:text-base font-semibold leading-snug drop-shadow-md">
					{title}
				</h3>
				<p className="text-xs sm:text-[13px] font-normal leading-snug mt-1 text-white/90 drop-shadow-md line-clamp-3">
					{description}
				</p>
			</div>
		</div>
	);
};
