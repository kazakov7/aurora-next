import React from 'react';
import { useRouter } from 'next/router';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Keyboard } from 'swiper';
import { Destination } from '../../types/destination/destination';
import { getImageUrl } from '../../config';
import { ApolloError } from '@apollo/client';
import { useI18n } from '../../i18n';
import { motion, useReducedMotion } from 'framer-motion';
import { RevealOnScroll } from '../motion/RevealOnScroll';
import { HoverLift } from '../motion/HoverLift';
import { HOME_EASE, useHomeInView } from '../../motion/homeChoreography';
import useDeviceDetect from '../../hooks/useDeviceDetect';

interface LiveDispatchesProps {
	destinations: Destination[];
	loading?: boolean;
	error?: ApolloError;
}

const destinationCardSizes = ['small', 'medium', 'featured', 'medium', 'small'];

const getDispatchEntrance = (index: number, total: number) => {
	const center = Math.floor(total / 2);
	const dist = Math.abs(index - center);
	const sign = index < center ? 1 : index > center ? -1 : 0;
	return {
		x: sign * (dist === 1 ? 16 : 28),
		y: dist === 0 ? 38 : dist === 1 ? 30 : 24,
		scale: dist === 0 ? 0.93 : 0.94,
		delay: 0.05 + dist * 0.1,
		duration: dist === 0 ? 0.66 : 0.6,
	};
};

const LiveDispatches = ({ destinations, loading, error }: LiveDispatchesProps) => {
	const router = useRouter();
	const { t, formatNumber } = useI18n();
	const device = useDeviceDetect();
	const isMobile = device === 'mobile';
	const shouldReduceMotion = Boolean(useReducedMotion());
	const { ref: desktopGridRef, inView: desktopGridInView } = useHomeInView<HTMLDivElement>({
		disabled: shouldReduceMotion,
	});
	const { ref: mobileSwiperRef, inView: mobileSwiperInView } = useHomeInView<HTMLDivElement>({
		disabled: shouldReduceMotion,
	});

	/** HANDLERS **/
	const navigateToDestination = (destinationId: string) => {
		router.push({
			pathname: '/destination/detail',
			query: { id: destinationId },
		});
	};

	const renderDispatchCard = (destination: Destination, index: number) => {
		const imageUrl = getImageUrl(destination.destinationImages?.[0]);
		const cardSize = destinationCardSizes[index] ?? 'small';

		return (
			<button
				type="button"
				className="traveler-destination-card"
				onClick={() => navigateToDestination(destination._id)}
			>
				{imageUrl ? <img src={imageUrl} alt={destination.destinationName} /> : null}
				<div className="destination-scrim" />
				<div className="destination-info">
					{cardSize === 'featured' ? <span className="top-pick-label">{t('home.dispatches.topPick')}</span> : null}
					<h3>{destination.destinationName}</h3>
					<p>
						{destination.destinationCountry} · {t('home.dispatches.views', { count: destination.destinationViews ?? 0, formatted: formatNumber(destination.destinationViews ?? 0, { notation: 'compact', maximumFractionDigits: 1 }) })}
					</p>
				</div>
			</button>
		);
	};

	return (
		<section className="live-dispatches-section">
			<div className="section-container">
				<RevealOnScroll distance={22} duration={0.62}>
					<div className="section-header">
						<div>
							<span className="section-tag">{t('home.dispatches.eyebrow')}</span>
							<h2 className="section-title">{t('home.dispatches.title')}</h2>
							<p className="section-subtitle">{t('home.dispatches.description')}</p>
						</div>
					</div>
				</RevealOnScroll>

				{loading ? <p className="destinations-empty-state">{t('home.dispatches.loading')}</p> : null}
				{!loading && error ? <p className="destinations-empty-state">{t('home.dispatches.unavailable')}</p> : null}

				{destinations.length > 0 ? (
					isMobile ? (
						<div ref={mobileSwiperRef} className="dispatches-mobile-swiper">
							<Swiper
								modules={[A11y, Keyboard]}
								keyboard={{ enabled: true }}
								spaceBetween={10}
								slidesPerView="auto"
								slidesOffsetBefore={16}
								slidesOffsetAfter={16}
								className="dispatches-swiper"
							>
								{destinations.map((destination, index) => (
									<SwiperSlide key={destination._id}>
										<motion.div
											className="dispatch-mobile-card-wrap"
											initial={shouldReduceMotion ? false : { opacity: 0, y: 28, scale: 0.95 }}
											animate={
												mobileSwiperInView
													? { opacity: 1, y: 0, scale: 1 }
													: { opacity: 0, y: 28, scale: 0.95 }
											}
											transition={{
												duration: shouldReduceMotion ? 0 : 0.56,
												delay: shouldReduceMotion ? 0 : Math.min(index, 4) * 0.08,
												ease: HOME_EASE,
											}}
										>
											{renderDispatchCard(destination, index)}
										</motion.div>
									</SwiperSlide>
								))}
							</Swiper>
						</div>
					) : (
						<div ref={desktopGridRef} className="travelers-destination-grid">
							{destinations.map((destination, index) => {
								const cardSize = destinationCardSizes[index] ?? 'small';
								const entrance = getDispatchEntrance(index, destinations.length);

								return (
									<motion.div
										key={destination._id}
										className={`dispatch-item ${cardSize}`}
										initial={
											shouldReduceMotion
												? false
												: {
														opacity: 0,
														x: entrance.x,
														y: entrance.y,
														scale: entrance.scale,
													}
										}
										animate={
											desktopGridInView
												? { opacity: 1, x: 0, y: 0, scale: 1 }
												: {
														opacity: 0,
														x: entrance.x,
														y: entrance.y,
														scale: entrance.scale,
													}
										}
										transition={{
											duration: shouldReduceMotion ? 0 : entrance.duration,
											delay: shouldReduceMotion ? 0 : entrance.delay,
											ease: HOME_EASE,
										}}
									>
										<HoverLift y={-4} scale={1.01} style={{ width: '100%', height: '100%' }}>
											{renderDispatchCard(destination, index)}
										</HoverLift>
									</motion.div>
								);
							})}
						</div>
					)
				) : null}

				{!loading && !error && destinations.length === 0 && (
					<p className="destinations-empty-state">{t('home.dispatches.empty')}</p>
				)}
			</div>
		</section>
	);
};

export default LiveDispatches;
