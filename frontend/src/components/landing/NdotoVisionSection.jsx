import { Link } from 'react-router-dom';

const NdotoVisionSection = () => (
    <section
	className='landingSection ndotoVision'
	aria-labelledby='ndoto-vision-heading'
    >
	<h2 id='ndoto-vision-heading'>The moment that inspired Ndoto</h2>
	<p>
	    Ndoto is an 18-year-old Congolese striker, born and raised
	    in the Democratic Republic of Congo, playing for Futtech FC,
	    in Nairobi, Kenya.
	    In a training session, a pass splits the defence.
	    He starts his run a second too early and is caught offside.
	    “Angalia line!” his coach calls. A month later, same mistake, he keeps
	    forgetting. What could he have seen from above that he missed on the pitch?
	</p>
	<p>
	    I'm Jean-Paul De Marie KYOKYA Kalulu, a fellow attacker playing striker,
	    and founder of Futtech. I know what if feels like to hear a
	    coach's feedback and need several more sessions to put it into
	    practice. With Futtech, I want coaches and players to use drone
	    footage to replay moments like Ndoto's run, see the defensive line,
	    and track how their positioning and decisions improve over time.
	</p>
	<p>
	    My vision for Ndoto is to help turn that footage into clips,
	    tactical breakdowns, and coaching notes that players can return to
	    between sessions. I want players and coaches across Africa to have
	    access to those development tools at home.
	</p>
	<Link className='button button--secondary' to='/ndoto-ai'>
	    Explore the Ndoto demo
	</Link>
    </section>
);

export default NdotoVisionSection;
