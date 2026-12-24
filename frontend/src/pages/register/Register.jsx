import useMobileMenuDismissal from '../../components/useMobileMenuDismissal';
import './register.scss';
import { Link, useNavigate } from 'react-router-dom';
import { normalizeError } from '../../services/apiClient';
import authService from '../../services/authService';
import { useState, useRef, useContext, useEffect } from 'react';
import { UserContext } from '../../contexts/userContext/UserContext';
import {
    registrationStart,
    registrationSuccess,
    registrationFailure,
    clearUserError,
} from '../../contexts/userContext/UserActions';
import HeroSection from '../../components/landing/HeroSection';
import ServicesSection from '../../components/landing/ServicesSection';
import AboutValueSection from '../../components/landing/AboutValueSection';
import NdotoVisionSection from '../../components/landing/NdotoVisionSection';
import BottomCtaSection from '../../components/landing/BottomCtaSection';
import GoogleSignInButton from '../../components/auth/GoogleSignInButton';

const Register = () => {
    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirm, setPasswordConfirm] = useState('');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { menuToggleRef, mobileMenuRef } = useMobileMenuDismissal(
        isMobileMenuOpen,
        setIsMobileMenuOpen,
    );

    const {
	dispatch,
	isFetching,
	error: registrationError,
    } = useContext(UserContext);

    const navigate = useNavigate();
    const emailRef = useRef(null);
    const fieldErrors = registrationError?.fields || {};
    const closeMobileMenu = () => setIsMobileMenuOpen(false);

    useEffect(() => () => dispatch(clearUserError()), [dispatch]);

    const handleStart = () => {
	const emailRegEx = /^[a-zA-Z0-9_.%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

	if (!emailRef.current) {
	    return;
	}

	if (emailRegEx.test(emailRef.current.value)) {
	    dispatch(clearUserError());

	    if (username) {
		setEmail(emailRef.current.value);
	    } else {
		dispatch(registrationFailure({ message: 'Invalid Username.' }));
	    }
	} else {
	    dispatch(registrationFailure({ message: 'Invalid Email.' }));
	}
    };

    const handleGoogleSuccess = async ({ credential }) => {
	if (!credential) {
	    dispatch(
		registrationFailure({
		    message: 'Google did not return a sign-in credential.',
		}),
	    );

	    return;
	}

	dispatch(registrationStart());

	const result = await authService.loginWithGoogle(credential);

	if (!result.success) {
	    dispatch(
		registrationFailure(
		    result.error || normalizeError(new Error('Google Sign-In failed.')),
		),
	    );
	    return;
	}

	dispatch(registrationSuccess(result.user));
	navigate('/login');
    };

    const handleGoogleError = (error) => {
	if (error?.silent) {
	    return;
	}

	dispatch(
	    registrationFailure({
		message: 'Google Sign-In was cancelled or failed.',
	    }),
	);
    };

    const handleRegister = async (e) => {
	e.preventDefault();
	dispatch(registrationStart());

	if (password !== passwordConfirm) {
	    dispatch(
		registrationFailure({
		    message: 'Passwords do not match.',
		    fields: { passwordConfirm: 'Passwords do not match.' },
		}),
	    );

	    return;
	}

	try {
	    const result = await authService.register({
		email,
		username,
		password,
		passwordConfirm,
	    });

	    if (!result.success) {
		const normalizedError =
		      result.error || normalizeError(new Error('Registration failed.'));

		if (
		    normalizedError?.fields?.email ||
			normalizedError?.fields?.username
		) {
		    setEmail('');
		    setUsername('');
		    setPassword('');
		    setPasswordConfirm('');
		}

		dispatch(registrationFailure(normalizedError));
		return;
	    }

	    dispatch(registrationSuccess(result.user));

	    navigate('/login');
	} catch (error) {
	    const normalizedError = error?.normalized || normalizeError(error);

	    if (normalizedError?.fields?.email || normalizedError?.fields?.username) {
		setEmail('');
		setUsername('');
		setPassword('');
		setPasswordConfirm('');
	    }

	    dispatch(registrationFailure(normalizedError));
	}
    };

    return (
	<div className='register'>
	    <header className='top'>
		<div className='wrapper'>
		    <img
			className='logo'
			src='/logo.png'
			alt='Logo of the Futtech Company'
		    />

		    <button
			type='button'
			className={`topMenuToggle ${isMobileMenuOpen ? 'active' : ''}`}
			aria-label={
			    isMobileMenuOpen
				? 'Close navigation menu'
				: 'Open navigation menu'
			}
			aria-expanded={isMobileMenuOpen}
			aria-controls='register-navigation'
			ref={menuToggleRef}
			onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
		    >
			<span />
			<span />
			<span />
		    </button>

		    <div
			id='register-navigation'
			ref={mobileMenuRef}
			className={`topActions ${isMobileMenuOpen ? 'active' : ''}`}
		    >
			<Link
			    to='/showcase'
			    className='button button--secondary'
			    onClick={closeMobileMenu}
			>
			    <span>Public Showcase</span>
			</Link>
			<Link
			    to='/ndoto-ai'
			    className='button button--secondary'
			    onClick={closeMobileMenu}
			>
			    <span>Ndoto</span>
			</Link>
			<Link
			    to='/about'
			    className='button button--secondary'
			    onClick={closeMobileMenu}
			>
			    <span>About</span>
			</Link>
			<Link to='/login' className='button logIn' onClick={closeMobileMenu}>
			    <span>Log In</span>
			</Link>
		    </div>
		</div>
	    </header>

	    <main className='registerMain' id='main-content' tabIndex={-1}>
		<HeroSection />
		<AboutValueSection />

		<section
		    className='landingSection conversionSection'
		    id='registration-form'
		    aria-labelledby='registration-heading'
		>
		    <div className='landingSection__header'>
			<h2 id='registration-heading'>
			    Get started with your first analysis
			</h2>
			<p>Create your Futtech account and send your footage for review.</p>
		    </div>

		    {!registrationError?.fields && registrationError?.message && (
			<div className='userPrompt'>{registrationError.message}</div>
		    )}

		    <GoogleSignInButton
			onSuccess={handleGoogleSuccess}
			onError={handleGoogleError}
			disabled={isFetching}
			text='signup_with'
		    />
		    {import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID && (
			    <div className='authDivider'>or</div>
		    )}

		    {email ? (
			<form className='membership' onSubmit={handleRegister}>
			    <input
				type='password'
				placeholder='Password'
				onChange={(e) => setPassword(e.target.value)}
				required
			    />
			    {fieldErrors.password && (
				<div className='fieldError'>{fieldErrors.password}</div>
			    )}

			    <input
				type='password'
				placeholder='Confirm password'
				onChange={(e) => setPasswordConfirm(e.target.value)}
				required
			    />
			    {fieldErrors.passwordConfirm && (
				<div className='fieldError'>{fieldErrors.passwordConfirm}</div>
			    )}

			    <button className='finish' type='submit' disabled={isFetching}>
				<span>Start</span>
			    </button>
			</form>
		    ) : (
			<div className='membership'>
			    <input
				type='email'
				placeholder='Email address'
				ref={emailRef}
				required
			    />
			    {fieldErrors.email && (
				<div className='fieldError'>{fieldErrors.email}</div>
			    )}

			    <input
				type='text'
				placeholder='Username'
				onChange={(e) => setUsername(e.target.value)}
				required
			    />
			    {fieldErrors.username && (
				<div className='fieldError'>{fieldErrors.username}</div>
			    )}

			    <button
				className='getStarted'
				type='button'
				onClick={handleStart}
			    >
				<span>Get Started</span>
			    </button>
			</div>
		    )}
		</section>

		<NdotoVisionSection />
		<ServicesSection />
		<BottomCtaSection />
	    </main>
	</div>
    );
};

export default Register;
