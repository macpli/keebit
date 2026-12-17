'use client';
import { signOut, useSession } from "next-auth/react";
import Link from 'next/link';
import React from 'react';
import Image from "next/image";

import defaultUserImage from '../public/default-user-image.png';
import { Keyboard } from "lucide-react";
import Sparkles from '@/public/Sparkles.svg';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from './ui/button';
import BackButton from './BackButton';

const Navbar = () => {
  const { data: session } = useSession();

  return (
    <div className='px-5 py-3 bg-white shadow-sm font-work-sans text-black flex items-center justify-between border-b'>
      <div className='text-center ml-2 md:ml-5 flex items-center gap-3 font-semibold'>
        <Link href="/" className='flex items-center gap-2 hover:opacity-80 transition-opacity'>
          <Keyboard />
          <span className="font-bold font-work-sans text-xl">
            keebit
          </span>
        </Link>
        <BackButton />
      </div>

      {session && session?.user ? (
        <div className='flex gap-3 md:gap-5 items-center mr-2 md:mr-5'>
          <Button variant="outline" asChild>
            <Link href="/toolbox" className="flex items-center gap-1">
              <Image src={Sparkles} alt="AI Detection sparkles" width={20} height={20} />
              AI Features
            </Link>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                {session.user.name || session.user.email || "Account"}
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={`/profile/${session.user.id}`}>Profile</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href='/'>Collections</Link>
              </DropdownMenuItem>

              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <button
                  onClick={() => signOut({ redirectTo: "/login" })}
                  className='w-full text-left cursor-pointer'
                >
                  Logout
                </button>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Link href={`/profile/${session.user.id}`} title="View Profile">
            {(session?.user.image ?? '').length > 0 ? (
              <Image
                src={session?.user.image ?? ''}
                alt={`Profile Picture of ${session.user.name || "User"}`}
                width={40}
                height={40}
                className="rounded-full object-cover h-10 w-10 border"
              />
            ) : (
              <Image
                src={defaultUserImage}
                alt={`Profile Picture of ${session.user.name || "User"}`}
                width={40}
                height={40}
                className="rounded-full object-cover h-10 w-10 border"
              />
            )}
          </Link>
        </div>
      ) : (
        <div className='flex items-center gap-2 mr-2 md:mr-5'>
          <Button variant="ghost" asChild>
            <Link href="/login">Log In</Link>
          </Button>
          <Button asChild>
            <Link href="/register">Sign Up</Link>
          </Button>
        </div>
      )}
    </div>
  );
};

export default Navbar;
