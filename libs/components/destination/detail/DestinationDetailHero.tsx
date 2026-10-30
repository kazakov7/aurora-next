import React, { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Destination } from '../../../types/destination/destination';
import { getImageUrl } from '../../../config';
import { useI18n } from '../../../i18n';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation, Pagination, Keyboard, A11y, Swiper as SwiperInstance } from 'swiper';
import { motion, AnimatePresence } from 'framer-motion';

interface DestinationDetailHeroProps {
	destination: Destination;
}

const DestinationDetailHero = ({ destination }: DestinationDetailHeroProps) => {
	const { t } = useI18n();
	const [activeImageIndex, setActiveImageIndex] = useState(0);
	const [isLightboxOpen, setIsLightboxOpen] = useState(false);
	const swiperRef = useRef<SwiperInstance | null>(null);

	const destinationImages = useMemo(
		() => destination.destinationImages.map((image) => getImageUrl(image)).filter(Boolean),
		[destination.destinationImages],
	);
	const imageCount = destinationImages.length;

	/** LIFECYCLES **/
	useEffect(() => {
		setActiveImageIndex(0);
		swiperRef.current?.slideTo(0);
	}, [destination._id]);

	/** HANDLERS **/
	const handlePreviousImage = (e?: React.MouseEvent) => {
		if (e) e.stopPropagation();
		if (imageCount < 2) return;
		swiperRef.current?.slidePrev();
	};

	const handleNextImage = (e?: React.MouseEvent) => {
		if (e) e.stopPropagation();
		if (imageCount < 2) return;
		swiperRef.current?.slideNext();
	};

	const openLightbox = (index: number) => {
		setActiveImageIndex(index);
		setIsLightboxOpen(true);
	};

	const closeLightbox = useCallback(() => {
		setIsLightboxOpen(false);
	}, []);

	const lightboxNext = useCallback((e?: React.MouseEvent) => {
		if (e) e.stopPropagation();
		setActiveImageIndex((prev) => (prev + 1) % imageCount);
	}, [imageCount]);

	const lightboxPrev = useCallback((e?: React.MouseEvent) => {
		if (e) e.stopPropagation();
		setActiveImageIndex((prev) => (prev - 1 + imageCount) % imageCount);
	}, [imageCount]);

	/** KEYBOARD NAVIGATION **/
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (!isLightboxOpen) return;
			if (e.key === 'Escape') closeLightbox();
			if (e.key === 'ArrowRight') lightboxNext();
			if (e.key === 'ArrowLeft') lightboxPrev();
		};

		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [isLightboxOpen, closeLightbox, lightboxNext, lightboxPrev]);

	return (
		<>
			<section
				className="destination-editorial-gallery"
				aria-label={t('destinations.detailHero.imageGallery', { destinationName: destination.destinationName })}
			>
				{/* Breadcrumb Navigation */}
				<div className="gallery-breadcrumb-wrapper">
					<nav aria-label={t('common.breadcrumb')} className="gallery-breadcrumb-nav">
						<Link href="/destination" className="crumb-link">
							<span className="material-symbols-outlined crumb-home-icon">explore</span>
							<span>{t('navigation.destinations')}</span>
						</Link>
						<span className="crumb-sep">/</span>
						<Link
							href={{
								pathname: '/destination',
								query: { search: destination.destinationCountry },
							}}
							className="crumb-link"
						>
							{destination.destinationCountry}
						</Link>
						<span className="crumb-sep">/</span>
						<strong className="crumb-current">{destination.destinationName}</strong>
					</nav>
				</div>

				{/* Single Frame Swiper Hero with Frosted Glass Controls */}
				<div className="destination-gallery-container destination-swiper-container">
					{imageCount === 0 ? (
						<div className="gallery-empty-state">
							<span className="material-symbols-outlined">photo_library</span>
							<p>{t('destinations.detailHero.noImages')}</p>
						</div>
					) : (
						<Swiper
							modules={[Autoplay, Navigation, Pagination, Keyboard, A11y]}
							onSwiper={(swiper) => (swiperRef.current = swiper)}
							onSlideChange={(swiper) => setActiveImageIndex(swiper.realIndex)}
							slidesPerView={1}
							loop={imageCount > 1}
							speed={650}
							grabCursor={true}
							autoplay={
								imageCount > 1
									? {
											delay: 4500,
											disableOnInteraction: false,
											pauseOnMouseEnter: true,
									  }
									: false
							}
							keyboard={{ enabled: true }}
							className="destination-hero-swiper"
						>
							{destinationImages.map((image, index) => (
								<SwiperSlide key={`${image}-${index}`}>
									<div className="destination-slide-cell" onClick={() => openLightbox(index)}>
										<img
											src={image}
											alt={`${destination.destinationName} - ${index + 1}`}
											className="destination-slide-img"
										/>
										<div className="destination-slide-gradient" />
									</div>
								</SwiperSlide>
							))}
						</Swiper>
					)}

					{/* Bottom Left Scrim Info */}
					<div className="destination-hero-badge-overlay">
						<span className="destination-hero-country-pill">
							<span className="material-symbols-outlined pin-icon">location_on</span>
							{destination.destinationCountry}
						</span>
						<h1 className="destination-hero-title">{destination.destinationName}</h1>
					</div>

					{/* Navigation Controls Overlay */}
					{imageCount > 1 && (
						<div className="destination-gallery-controls">
							<button
								type="button"
								className="gallery-nav-btn prev"
								onClick={handlePreviousImage}
								aria-label={t('destinations.detailHero.previousImage')}
							>
								<span className="material-symbols-outlined">chevron_left</span>
							</button>

							<span className="gallery-counter-pill">
								<span className="material-symbols-outlined icon-camera">photo_camera</span>
								<span>
									{activeImageIndex + 1} / {imageCount}
								</span>
							</span>

							<button
								type="button"
								className="gallery-nav-btn next"
								onClick={handleNextImage}
								aria-label={t('destinations.detailHero.nextImage')}
							>
								<span className="material-symbols-outlined">chevron_right</span>
							</button>

							<button
								type="button"
								className="gallery-view-all-btn"
								onClick={() => openLightbox(activeImageIndex)}
								aria-label={t('destinations.detailHero.moreImages')}
							>
								<span className="material-symbols-outlined">fullscreen</span>
								<span>{t('destinations.detailHero.photos', { imageCount })}</span>
							</button>
						</div>
					)}
				</div>

				{/* Thumbnail Strip */}
				{imageCount > 1 && (
					<div className="destination-thumbnails-strip">
						{destinationImages.map((img, idx) => (
							<button
								key={idx}
								type="button"
								className={`thumb-btn ${idx === activeImageIndex ? 'is-active' : ''}`}
								onClick={() => {
									setActiveImageIndex(idx);
									swiperRef.current?.slideToLoop(idx);
								}}
								aria-label={t('destinations.detailHero.showImage', { index: idx + 1, imageCount })}
							>
								<img src={img} alt="" className="thumb-img" />
							</button>
						))}
					</div>
				)}
			</section>

			{/* Fullscreen Lightbox Modal */}
			<AnimatePresence>
				{isLightboxOpen && (
					<motion.div
						className="destination-lightbox-backdrop"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						onClick={closeLightbox}
					>
						<div className="destination-lightbox-content" onClick={(e) => e.stopPropagation()}>
							<button
								type="button"
								className="lightbox-close-btn"
								onClick={closeLightbox}
								aria-label={t('common.close')}
							>
								<span className="material-symbols-outlined">close</span>
							</button>

							{imageCount > 1 && (
								<button
									type="button"
									className="lightbox-nav-btn prev"
									onClick={lightboxPrev}
									aria-label={t('destinations.detailHero.previousImage')}
								>
									<span className="material-symbols-outlined">chevron_left</span>
								</button>
							)}

							<div className="lightbox-image-box">
								<img
									src={destinationImages[activeImageIndex]}
									alt={`${destination.destinationName} - ${activeImageIndex + 1}`}
									className="lightbox-main-img"
								/>
								<div className="lightbox-caption-bar">
									<span className="caption-title">
										{destination.destinationName}, {destination.destinationCountry}
									</span>
									<span className="caption-counter">
										{activeImageIndex + 1} / {imageCount}
									</span>
								</div>
							</div>

							{imageCount > 1 && (
								<button
									type="button"
									className="lightbox-nav-btn next"
									onClick={lightboxNext}
									aria-label={t('destinations.detailHero.nextImage')}
								>
									<span className="material-symbols-outlined">chevron_right</span>
								</button>
							)}
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</>
	);
};

export default DestinationDetailHero;
