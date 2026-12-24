import { useEffect, useRef } from 'react';

const useMobileMenuDismissal = (isMobileMenuOpen, setIsMobileMenuOpen) => {
    const menuToggleRef = useRef(null);
    const mobileMenuRef = useRef(null);

    useEffect(() => {
	if (!isMobileMenuOpen) return;

	const handleKeyDown = (event) => {
	    if (event.key === 'Escape') {
		setIsMobileMenuOpen(false);
		menuToggleRef.current?.focus();
	    }
	};

	const handleOutsideClick = (event) => {
	    if (
		!mobileMenuRef.current?.contains(event.target) &&
		!menuToggleRef.current?.contains(event.target)
	    ) {
		setIsMobileMenuOpen(false);
	    }
	};

	document.addEventListener('keydown', handleKeyDown);
	document.addEventListener('click', handleOutsideClick, true);

	return () => {
	    document.removeEventListener('keydown', handleKeyDown);
	    document.removeEventListener('click', handleOutsideClick, true);
	};
    }, [isMobileMenuOpen, setIsMobileMenuOpen]);

    return { menuToggleRef, mobileMenuRef };
};

export default useMobileMenuDismissal;
