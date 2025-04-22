import { IconButton } from "@chakra-ui/react"
import { BsThreeDotsVertical } from "react-icons/bs"
import { MenuContent, MenuRoot, MenuTrigger } from "../ui/menu"

import type { TagPublic } from "@/client"
import DeleteTag from "../Admin/DeleteTag"
import EditTag from "../Admin/EditTag"

interface TagActionsMenuProps {
    tag: TagPublic
}

export const TagActionsMenu = ({ tag }: TagActionsMenuProps) => {
    return (
        <MenuRoot>
            <MenuTrigger asChild>
                <IconButton variant="ghost" color="inherit">
                    <BsThreeDotsVertical />
                </IconButton>
            </MenuTrigger>
            <MenuContent>
                <EditTag tag={tag} />
                <DeleteTag id={tag.id} />
            </MenuContent>
        </MenuRoot>
    )
}
