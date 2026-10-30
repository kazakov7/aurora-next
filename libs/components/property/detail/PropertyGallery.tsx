import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Property } from '../../../types/property/property';
import { getImageUrl } from '../../../config';
import { useI18n } from '../../../i18n';
import { motion, AnimatePresence } from 'framer-motion';
import { appleEase } from '../../../motion/transitions';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation, Pagination, Keyboard, A11y, Swiper as SwiperInstance } from 'swiper';

interface PropertyGalleryProps {
	property: Property;
}

const PropertyGallery = ({ property }: PropertyGalleryProps) => {
	const { t } = useI18n();
	const [activeModalIdx, setActiveModalIdx] = useState<number | null>(null);
	const [currentSlide, setCurrentSlide] = useState(0);
	const swiperRef = useRef<SwiperInstance | null>(null);

	const galleryImages = (property.propertyImages || [])
		.map((image, index) => ({
			url: getImageUrl(image),
			title: t('hotels.gallery.photoTitle', { propertyName: property.propertyName, index: index + 1 }),
			badge: property.propertyCity ? t('hotels.gallery.cityView', { city: property.propertyCity }) : '',
		}))
		.filter((image) => Boolean(image.url));

	/** HANDLERS **/
	const closeLightbox = useCallback(() => setActiveModalIdx(null), []);
	const nextPhoto = useCallback((event?: React.MouseEvent) => {
		if (event) event.stopPropagation();
		setActiveModalIdx((current) => (current !== null ? (current + 1) % galleryImages.length : null));
	}, [galleryImages.length]);
	const prevPhoto = useCallback((event?: React.MouseEvent) => {
		if (event) event.stopPropagation();
		setActiveModalIdx((current) => (current !== null ? (current - 1 + galleryImages.length) % galleryImages.length : null));
	}, [galleryImages.length]);

	/** KEYBOARD NAVIGATION **/
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (activeModalIdx === null) return;
			if (e.key === 'Escape') closeLightbox();
			if (e.key === 'ArrowRight') nextPhoto();
			if (e.key === 'ArrowLeft') prevPhoto();
		};

		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [activeModalIdx, closeLightbox, nextPhoto, prevPhoto]);

	if (!galleryImages.length) {
		return (
			<div className="property-gallery-empty-state">
				<span className="material-symbols-outlined">photo_library</span>
				<p>{t('hotels.gallery.noPhotos')}</p>
			</div>
		);
	}

	return (
		<>
			<div className="property-gallery-container property-gallery-swiper-container">
				<Swiper
					modules={[Autoplay, Navigation, Pagination, Keyboard, A11y]}
					onSwiper={(swiper) => (swiperRef.current = swiper)}
					onSlideChange={(swiper) => setCurrentSlide(swiper.realIndex)}
					slidesPerView={1}
					loop={galleryImages.length > 1}
					speed={650}
					grabCursor={true}
					autoplay={
						galleryImages.length > 1
							? {
									delay: 4000,
									disableOnInteraction: false,
									pauseOnMouseEnter: true,
							  }
							: false
					}
					pagination={{
						clickable: true,
						el: '.gallery-swiper-pagination',
					}}
					className="property-gallery-swiper"
				>
					{galleryImages.map((image, index) => (
						<SwiperSlide key={`${image.url}-${index}`}>
							<div
								className="gallery-slide-cell"
								onClick={() => setActiveModalIdx(index)}
							>
								<img src={image.url} alt={image.title} className="gallery-slide-img" />
								<div className="gallery-gradient-scrim" />
							</div>
						</SwiperSlide>
					))}
				</Swiper>

				{/* Overlay Meta (City Badge & Property Title) */}
				<div className="gallery-overlay-meta">
					{galleryImages[currentSlide]?.badge ? (
						<span className="gallery-badge-pill">{galleryImages[currentSlide].badge}</span>
					) : null}
					<p className="gallery-caption-title">{property.propertyName}</p>
				</div>

				{/* Manual Swiper Navigation Arrows */}
				{galleryImages.length > 1 ? (
					<>
						<button
							type="button"
							className="gallery-swiper-nav-btn prev"
							aria-label="Previous photo"
							onClick={(e) => {
								e.stopPropagation();
								swiperRef.current?.slidePrev();
							}}
						>
							<span className="material-symbols-outlined">chevron_left</span>
						</button>
						<button
							type="button"
							className="gallery-swiper-nav-btn next"
							aria-label="Next photo"
							onClick={(e) => {
								e.stopPropagation();
								swiperRef.current?.slideNext();
							}}
						>
							<span className="material-symbols-outlined">chevron_right</span>
						</button>
					</>
				) : null}

				{/* Top Right: Slide Counter */}
				{galleryImages.length > 1 ? (
					<div className="gallery-counter-pill">
						<span className="material-symbols-outlined">photo_camera</span>
						<span>{currentSlide + 1} / {galleryImages.length}</span>
					</div>
				) : null}

				{/* Bottom Right: View All Photos Button */}
				<motion.button
					type="button"
					className="view-all-photos-btn"
					onClick={() => setActiveModalIdx(currentSlide)}
					whileHover={{ scale: 1.03, y: -2 }}
					whileTap={{ scale: 0.97 }}
					transition={{ duration: 0.2, ease: appleEase }}
				>
					<span className="material-symbols-outlined">photo_library</span>
					<span>{t('hotels.gallery.viewAllPhotos', { count: galleryImages.length })}</span>
				</motion.button>

				{/* Pagination Dots */}
				{galleryImages.length > 1 ? <div className="gallery-swiper-pagination" /> : null}
			</div>

			<AnimatePresence>
				{activeModalIdx !== null ? (
					<motion.div
						className="gallery-lightbox-modal"
						onClick={closeLightbox}
						role="dialog"
						aria-modal="true"
						aria-label={t('hotels.gallery.hotelPhotos')}
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.25, ease: appleEase }}
					>
						<motion.div
							className="lightbox-content"
							onClick={(event) => event.stopPropagation()}
							initial={{ opacity: 0, scale: 0.95, y: 12 }}
							animate={{ opacity: 1, scale: 1, y: 0 }}
							exit={{ opacity: 0, scale: 0.96, y: 8 }}
							transition={{ duration: 0.28, ease: appleEase }}
						>
							<button
								className="lightbox-close-btn"
								type="button"
								aria-label={t('hotels.gallery.closePhotos')}
								onClick={closeLightbox}
							>
								<span className="material-symbols-outlined">close</span>
							</button>

							{galleryImages.length > 1 ? (
								<button
									className="lightbox-nav-btn prev"
									type="button"
									aria-label={t('hotels.gallery.previousPhoto')}
									onClick={prevPhoto}
								>
									<span className="material-symbols-outlined">chevron_left</span>
								</button>
							) : null}

							<div className="lightbox-image-wrapper">
								<AnimatePresence mode="wait">
									<motion.img
										key={activeModalIdx}
										src={galleryImages[activeModalIdx].url}
										alt={galleryImages[activeModalIdx].title}
										className="lightbox-img"
										initial={{ opacity: 0, x: 20 }}
										animate={{ opacity: 1, x: 0 }}
										exit={{ opacity: 0, x: -20 }}
										transition={{ duration: 0.2 }}
									/>
								</AnimatePresence>
								<div className="lightbox-caption">
									<span className="lightbox-counter">
										{t('hotels.gallery.photoOf', {
											current: activeModalIdx + 1,
											total: galleryImages.length,
										})}
									</span>
									<h4>{galleryImages[activeModalIdx].title}</h4>
									<p>{galleryImages[activeModalIdx].badge || property.propertyName}</p>
								</div>
							</div>

							{galleryImages.length > 1 ? (
								<button
									className="lightbox-nav-btn next"
									type="button"
									aria-label={t('hotels.gallery.nextPhoto')}
									onClick={nextPhoto}
								>
									<span className="material-symbols-outlined">chevron_right</span>
								</button>
							) : null}
						</motion.div>
					</motion.div>
				) : null}
			</AnimatePresence>
		</>
	);
};

export default PropertyGallery;
