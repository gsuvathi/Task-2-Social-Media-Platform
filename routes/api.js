const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Post = require('../models/Post');
const auth = require('../middleware/auth');
const router = express.Router();

function makeToken(user) {
  return jwt.sign({ userId:user._id }, process.env.JWT_SECRET, { expiresIn:'7d' });
}
router.post('/auth/register', async (req,res)=>{
  try {
    const {name,email,password}=req.body;
    if(!name||!email||!password||password.length<6) return res.status(400).json({message:'Enter all fields and use a password of at least 6 characters.'});
    if(await User.findOne({email})) return res.status(409).json({message:'Email is already registered.'});
    const user=await User.create({name,email,password:await bcrypt.hash(password,10),bio:'',following:[]});
    res.status(201).json({token:makeToken(user),user:{id:user._id,name:user.name,email:user.email,bio:user.bio}});
  } catch(e){res.status(500).json({message:'Could not create account.'});}
});
router.post('/auth/login',async(req,res)=>{
  const user=await User.findOne({email:(req.body.email||'').toLowerCase()});
  if(!user||!(await bcrypt.compare(req.body.password||'',user.password))) return res.status(401).json({message:'Invalid email or password.'});
  res.json({token:makeToken(user),user:{id:user._id,name:user.name,email:user.email,bio:user.bio}});
});
router.get('/me',auth,async(req,res)=>res.json({id:req.user._id,name:req.user.name,email:req.user.email,bio:req.user.bio}));
router.get('/users',auth,async(req,res)=>{
  const users=await User.find({_id:{$ne:req.user._id}}).select('name email bio following').sort({name:1});
  res.json(users.map(u=>({...u.toObject(),isFollowing:u.following.some(id=>id.equals(req.user._id))})));
});
router.get('/profile/:id',auth,async(req,res)=>{
  const user=await User.findById(req.params.id).select('name email bio following createdAt');
  if(!user)return res.status(404).json({message:'User not found.'});
  const posts=await Post.find({author:user._id}).sort({createdAt:-1}).populate('author','name');
  res.json({user:{id:user._id,name:user.name,email:user.email,bio:user.bio,followers:user.followers.length,following:user.following.length},posts});
});
router.put('/profile',auth,async(req,res)=>{
  req.user.name=(req.body.name||req.user.name).trim();
  req.user.bio=(req.body.bio||'').trim().slice(0,180);
  await req.user.save();
  res.json({message:'Profile updated.',user:{name:req.user.name,bio:req.user.bio}});
});
router.post('/follow/:id',auth,async(req,res)=>{
  if(String(req.user._id)===req.params.id)return res.status(400).json({message:'You cannot follow yourself.'});
  const target=await User.findById(req.params.id); if(!target)return res.status(404).json({message:'User not found.'});
  const already=target.followers.some(id=>id.equals(req.user._id));
  if(already){target.followers.pull(req.user._id);req.user.following.pull(target._id);}
  else{target.followers.addToSet(req.user._id);req.user.following.addToSet(target._id);}
  await Promise.all([target.save(),req.user.save()]);
  res.json({message:already?'Unfollowed user.':'Now following user.',following:!already});
});
router.get('/posts',auth,async(req,res)=>{
  const posts=await Post.find().sort({createdAt:-1}).populate('author','name').populate('comments.author','name');
  res.json(posts.map(p=>({...p.toObject(),likedByMe:p.likes.some(id=>id.equals(req.user._id))})));
});
router.post('/posts',auth,async(req,res)=>{
  const content=(req.body.content||'').trim();
  if(!content)return res.status(400).json({message:'Write something before posting.'});
  const post=await Post.create({author:req.user._id,content});
  res.status(201).json(await post.populate('author','name'));
});
router.post('/posts/:id/like',auth,async(req,res)=>{
  const post=await Post.findById(req.params.id);if(!post)return res.status(404).json({message:'Post not found.'});
  const liked=post.likes.some(id=>id.equals(req.user._id));
  if(liked)post.likes.pull(req.user._id);else post.likes.addToSet(req.user._id);
  await post.save();res.json({likes:post.likes.length,liked:!liked});
});
router.post('/posts/:id/comments',auth,async(req,res)=>{
  const text=(req.body.text||'').trim();if(!text)return res.status(400).json({message:'Comment cannot be empty.'});
  const post=await Post.findById(req.params.id);if(!post)return res.status(404).json({message:'Post not found.'});
  post.comments.push({author:req.user._id,text});await post.save();
  res.json(await post.populate('comments.author','name'));
});
router.delete('/posts/:id',auth,async(req,res)=>{
  const post=await Post.findById(req.params.id);if(!post)return res.status(404).json({message:'Post not found.'});
  if(!post.author.equals(req.user._id))return res.status(403).json({message:'You can delete only your own posts.'});
  await post.deleteOne();res.json({message:'Post deleted.'});
});
module.exports=router;
