"use client"
import React, { use } from 'react'
import { supabase } from "../lib/supabaseclient"
import { useEffect, useState } from 'react';
import Comments from "../../components/comments";
import Post from '@/components/common/post';
export default function Home() {
  const[search, setSearch]=useState("")
  const [user, setUser] = useState(null);
  const [Posts, setPosts] = useState([]);//state to hold posts from database
  const [votesByPost, setVotesByPost] = useState({}); // { [postId]: 'up' | 'down' }
  const handleChange=(e)=>{
    setSearch(e.target.value)
  }
  const fetchPosts = async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .ilike("title",`%${search}%`)
        .order('created_at', { ascending: false });
      setPosts(data || []);//sets posts to data fetched from database
      if (error) {
        console.error('Error fetching posts:', error);
      }

    };
  useEffect(() => {
    
    
    fetchPosts();
  }, []);
  useEffect(() => {
  // Extract query parameters from the current URL
  const urlParams = new URLSearchParams(window.location.search);
  const sessionKey = urlParams.get("accessid");

  // Case 1: Use localStorage if user is already saved and no new sessionKey
  const savedUser = localStorage.getItem("user");
  if (savedUser && !sessionKey) {
    setUser(JSON.parse(savedUser));
    return; // Exit early
  }

  // Case 2: If sessionKey exists (fresh login from SSO)
  if (sessionKey) {
    fetch("https://sso.tech-iitb.org/project/getuserdata", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: sessionKey }),
    })
      .then((res) => res.json())
      .then(async (data) => {
        console.log("User Data:", data);

        // Rebuild the object with your own fields
        const newData = {
          id: crypto.randomUUID(),
          name: data.name,
          roll: data.roll,
          department: data.department,
          degree: data.degree,
          role: "student",
        };

        //  STEP 1: Check if user already exists in Supabase
        const { data: existingUser, error: checkError } = await supabase
          .from("users")
          .select("*")
          .eq("roll", newData.roll)
          .maybeSingle(); // safer than .single() if no row exists

        if (checkError && checkError.code !== "PGRST116") {
          console.error("Error checking user:", checkError.message);
          return;
        }

        if (existingUser) {
          // IF user already exists
          console.log("User already exists:", existingUser);
          setUser(existingUser);
          localStorage.setItem("user", JSON.stringify(existingUser));
        } else {
          // ELSE: Insert the new user
          console.log("No existing user found. Inserting new one...");
          const { data: inserted, error: insertError } = await supabase
            .from("users")
            .insert([newData])
            .select()
            .single();

          if (insertError) {
            console.error("Supabase Insert Error:", insertError.message);
          } else {
            console.log("Inserted into Supabase:", inserted);
            setUser(inserted);
            localStorage.setItem("user", JSON.stringify(inserted));
          }
        }

        // Save sessionKey
        localStorage.setItem("sessionKey", sessionKey);
      })
      .catch((err) => console.error("Fetch error:", err));
  }
}, []);

  // Load vote state for the current session/user from localStorage
  useEffect(() => {
    const currentSessionKey = localStorage.getItem("sessionKey") || "anon";
    const stored = localStorage.getItem(`votes:${currentSessionKey}`);
    try {
      const parsed = stored ? JSON.parse(stored) : {};
      setVotesByPost(parsed && typeof parsed === 'object' ? parsed : {});
    } catch {
      setVotesByPost({});
    }
  }, [user]);

  const getVote = (postId) => votesByPost[postId] || null; // 'up' | 'down' | null
  const setVote = (postId, value) => {
    setVotesByPost(prev => {
      const next = { ...prev };
      if (value === null) delete next[postId]; else next[postId] = value;
      const currentSessionKey = localStorage.getItem("sessionKey") || "anon";
      localStorage.setItem(`votes:${currentSessionKey}`, JSON.stringify(next));
      return next;
    })
  }



  const handleUpvote = async (post) => { // toggleable upvote with switch from downvote
    const current = getVote(post.id);
    let deltaUp = 0;
    let deltaDown = 0;
    let nextVote = null;
    if (current === 'up') {
      // remove upvote
      deltaUp = -1;
      nextVote = null;
    } else if (current === 'down') {
      // switch down -> up
      deltaUp = 1;
      deltaDown = -1;
      nextVote = 'up';
    } else {
      // add upvote
      deltaUp = 1;
      nextVote = 'up';
    }

    const { error } = await supabase
      .from("posts")
      .update({ upvotes: post.upvotes + deltaUp, downvotes: post.downvotes + deltaDown })
      .eq("id", post.id)

    if (error) console.error(error)
    else {
      setPosts(prev => prev.map(p => p.id === post.id ? { ...p, upvotes: p.upvotes + deltaUp, downvotes: p.downvotes + deltaDown } : p))
      setVote(post.id, nextVote);
    }
  }


  const handleDownvote = async (post) => { // toggleable downvote with switch from upvote
    const current = getVote(post.id);
    let deltaUp = 0;
    let deltaDown = 0;
    let nextVote = null;
    if (current === 'down') {
      // remove downvote
      deltaDown = -1;
      nextVote = null;
    } else if (current === 'up') {
      // switch up -> down
      deltaUp = -1;
      deltaDown = 1;
      nextVote = 'down';
    } else {
      // add downvote
      deltaDown = 1;
      nextVote = 'down';
    }

    const { error } = await supabase
      .from("posts")
      .update({ upvotes: post.upvotes + deltaUp, downvotes: post.downvotes + deltaDown })
      .eq("id", post.id)

    if (error) console.error(error)
    else {
      setPosts(prev => prev.map(p => p.id === post.id ? { ...p, upvotes: p.upvotes + deltaUp, downvotes: p.downvotes + deltaDown } : p))
      setVote(post.id, nextVote);
    }
  }



  console.log(Posts);
  return (
    <>
    <div className='flex  justify-center items-center gap-20'><input type="text" value={search} onChange={handleChange} placeholder='Search' className='px-4 py-2 rounded-full w-1/2 bg-white text-black'/>
        <button className='rounded-full text-xl bg-blue-400 px-5' onClick={fetchPosts} >Search</button></div>
      <div className='p-5 bg-amber-100 min-h-screen justify-center items-center flex flex-col'>
        
        {Posts.map((post) => (//maps through each post in the posts table in database
          <Post post={post} key={post.id} />))}
      </div>

    </>
  )
}