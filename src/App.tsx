import React, { useEffect, useState } from 'react';
import { auth, db, onSnapshot, collection, doc, setDoc, getDoc, query, where } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AppState, UserProfile, Transaction, Task, Asset, Goal, Milestone, WishlistItem, Challenge, Mood, Debt, LoveNote, DateIdea } from './types';
import Auth from './components/Auth';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import Transactions from './components/Transactions';
import Tasks from './components/Tasks';
import Assets from './components/Assets';
import Goals from './components/Goals';
import Wishlist from './components/Wishlist';
import Challenges from './components/Challenges';
import MoodTracker from './components/MoodTracker';
import Debts from './components/Debts';
import Nurture from './components/Nurture';
import Profile from './components/Profile';
import ErrorBoundary from './components/ErrorBoundary';
import { motion, AnimatePresence } from 'motion/react';

// Validate that a string is a valid Firestore document ID (no slashes, no empty, no excessive length)
function isValidFirestoreDocId(id: string | null | undefined): boolean {
  if (!id || typeof id !== 'string') return false;
  const trimmed = id.trim();
  if (trimmed.length === 0 || trimmed.includes('/')) return false;
  return true;
}

export default function App() {
  const [state, setState] = useState<AppState>({
    user: null,
    partner: null,
    transactions: [],
    tasks: [],
    assets: [],
    goals: [],
    milestones: [],
    wishlist: [],
    challenges: [],
    moods: [],
    debts: [],
    notes: [],
    dateIdeas: [],
    loading: true,
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const userDoc = await getDoc(userDocRef);

        let userProfile: UserProfile;
        if (!userDoc.exists()) {
          userProfile = {
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName,
            email: firebaseUser.email,
            photoURL: firebaseUser.photoURL,
            salary: 0,
          };
          await setDoc(userDocRef, userProfile);
        } else {
          userProfile = userDoc.data() as UserProfile;
        }

        setState(prev => ({ ...prev, user: userProfile, loading: false }));
      } else {
        setState({
          user: null,
          partner: null,
          transactions: [],
          tasks: [],
          assets: [],
          goals: [],
          milestones: [],
          wishlist: [],
          challenges: [],
          moods: [],
          debts: [],
          notes: [],
          dateIdeas: [],
          loading: false,
        });
      }
      setIsAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!state.user) return;

    // Listen to current user profile for changes (like partnerId or salary)
    const unsubUser = onSnapshot(doc(db, 'users', state.user.uid), (doc) => {
      if (doc.exists()) {
        setState(prev => ({ ...prev, user: doc.data() as UserProfile }));
      }
    });

    // Listen to partner profile if exists and valid
    let unsubPartner: (() => void) | undefined;
    if (state.user.partnerId) {
      // Validate partnerId before using as Firestore doc ID
      if (!isValidFirestoreDocId(state.user.partnerId)) {
        console.warn('Invalid partnerId detected, skipping partner snapshot:', state.user.partnerId);
        setState(prev => ({ ...prev, partner: null }));
      } else {
        try {
          unsubPartner = onSnapshot(doc(db, 'users', state.user.partnerId), (doc) => {
            if (doc.exists()) {
              setState(prev => ({ ...prev, partner: doc.data() as UserProfile }));
            }
          }, (error) => {
            console.error('Partner snapshot error:', error);
          });
        } catch (error) {
          console.error('Failed to subscribe to partner:', error);
          setState(prev => ({ ...prev, partner: null }));
        }
      }
    } else {
      setState(prev => ({ ...prev, partner: null }));
    }

    // Listen to shared data
    const unsubTransactions = onSnapshot(collection(db, 'transactions'), (snapshot) => {
      const transactionsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
      setState(prev => ({ ...prev, transactions: transactionsData }));
    });

    const unsubTasks = onSnapshot(collection(db, 'tasks'), (snapshot) => {
      const tasksData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
      setState(prev => ({ ...prev, tasks: tasksData }));
    });

    const unsubAssets = onSnapshot(collection(db, 'assets'), (snapshot) => {
      const assetsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Asset));
      setState(prev => ({ ...prev, assets: assetsData }));
    });

    const unsubGoals = onSnapshot(collection(db, 'goals'), (snapshot) => {
      const goalsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Goal));
      setState(prev => ({ ...prev, goals: goalsData }));
    });

    const unsubMilestones = onSnapshot(collection(db, 'milestones'), (snapshot) => {
      const milestonesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Milestone));
      setState(prev => ({ ...prev, milestones: milestonesData }));
    });

    const unsubWishlist = onSnapshot(collection(db, 'wishlist'), (snapshot) => {
      const wishlistData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WishlistItem));
      setState(prev => ({ ...prev, wishlist: wishlistData }));
    });

    const unsubChallenges = onSnapshot(collection(db, 'challenges'), (snapshot) => {
      const challengesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Challenge));
      setState(prev => ({ ...prev, challenges: challengesData }));
    });

    const unsubMoods = onSnapshot(collection(db, 'moods'), (snapshot) => {
      const moodsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Mood));
      setState(prev => ({ ...prev, moods: moodsData }));
    });

    const unsubDebts = onSnapshot(collection(db, 'debts'), (snapshot) => {
      const debtsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Debt));
      setState(prev => ({ ...prev, debts: debtsData }));
    });

    const unsubNotes = onSnapshot(collection(db, 'notes'), (snapshot) => {
      const notesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as LoveNote));
      setState(prev => ({ ...prev, notes: notesData }));
    });

    const unsubDateIdeas = onSnapshot(collection(db, 'dateIdeas'), (snapshot) => {
      const dateIdeasData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DateIdea));
      setState(prev => ({ ...prev, dateIdeas: dateIdeasData }));
    });

    return () => {
      unsubUser();
      unsubPartner?.();
      unsubTransactions();
      unsubTasks();
      unsubAssets();
      unsubGoals();
      unsubMilestones();
      unsubWishlist();
      unsubChallenges();
      unsubMoods();
      unsubDebts();
      unsubNotes();
      unsubDateIdeas();
    };
  }, [state.user?.uid, state.user?.partnerId]);

  if (state.loading || !isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="h-12 w-12 border-4 border-indigo-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!state.user) {
    return <Auth />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard state={state} />;
      case 'transactions': return <Transactions state={state} />;
      case 'tasks': return <Tasks state={state} />;
      case 'goals': return <Goals state={state} />;
      case 'debts': return <Debts state={state} />;
      case 'challenges': return <Challenges state={state} />;
      case 'mood': return <MoodTracker state={state} />;
      case 'nurture': return <Nurture state={state} />;
      case 'wishlist': return <Wishlist state={state} />;
      case 'assets': return <Assets state={state} />;
      case 'profile': return <Profile state={state} />;
      default: return <Dashboard state={state} />;
    }
  };

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.2 }}
        >
          {renderContent()}
        </motion.div>
      </AnimatePresence>
    </Layout>
  );
}
