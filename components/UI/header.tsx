"use client"
import Image from "next/image";
import {
  Navbar, NavbarBrand, NavbarContent,
  NavbarItem, Link, Button
} from "@heroui/react";

export default function App() {
  return (
    <Navbar
      shouldHideOnScroll
      className="bg-[#0A0A0F] border-b border-[#1a1a24]"
      maxWidth="full"
    >
      <NavbarBrand className="gap-2">
        {/* LOGO */}
        <Image
          src="/logo.jpg"
          alt="Logo"
          width={36}
          height={36}
          className="rounded-md object-contain"
        />
        
        {/* Brand text */}
        <p className="font-bold text-[#00E0FF] tracking-wide text-lg">
          CACTUS EXCHANGE
        </p>
      </NavbarBrand>

      <NavbarContent className="hidden sm:flex gap-6" justify="center">
        <NavbarItem>
          <Link className="text-gray-300 hover:text-[#00E0FF]" href="#">
            Features
          </Link>
        </NavbarItem>
        <NavbarItem isActive>
          <Link aria-current="page" className="text-[#00E0FF]" href="#">
            Customers
          </Link>
        </NavbarItem>
        <NavbarItem>
          <Link className="text-gray-300 hover:text-[#00E0FF]" href="#">
            Integrations
          </Link>
        </NavbarItem>
      </NavbarContent>

      <NavbarContent justify="end">
        <NavbarItem className="hidden lg:flex">
          <Link className="text-gray-300 hover:text-[#00E0FF]" href="#">Login</Link>
        </NavbarItem>
        <NavbarItem>
          <Button
            as={Link}
            href="#"
            className="bg-gradient-to-r from-purple-600 to-pink-500 text-white font-bold shadow-md hover:opacity-90"
            variant="flat"
          >
            Sign Up
          </Button>
        </NavbarItem>
      </NavbarContent>
    </Navbar>
  );
}
