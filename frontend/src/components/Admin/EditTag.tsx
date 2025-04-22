import { useMutation, useQueryClient } from "@tanstack/react-query"
import { type SubmitHandler, useForm } from "react-hook-form"

import {
    Button,
    DialogActionTrigger,
    DialogRoot,
    DialogTrigger,
    Input,
    Text,
    VStack,
} from "@chakra-ui/react"
import { useState } from "react"
import { FaExchangeAlt } from "react-icons/fa"

import { type TagPublic, type TagUpdate, TagsService } from "@/client"
import type { ApiError } from "@/client/core/ApiError"
import useCustomToast from "@/hooks/useCustomToast"
import { handleError } from "@/utils"
import {
    DialogBody,
    DialogCloseTrigger,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "../ui/dialog"
import { Field } from "../ui/field"

interface EditTagProps {
    tag: TagPublic
}

const EditTag = ({ tag }: EditTagProps) => {
    const [isOpen, setIsOpen] = useState(false)
    const queryClient = useQueryClient()
    const { showSuccessToast } = useCustomToast()

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<TagUpdate>({
        mode: "onBlur",
        criteriaMode: "all",
        defaultValues: {
            name: tag.name,
        },
    })

    const mutation = useMutation({
        mutationFn: (data: TagUpdate) =>
            TagsService.updateTag({
                id: tag.id,
                requestBody: data,
            }),
        onSuccess: () => {
            showSuccessToast("Tag updated successfully.")
            reset()          // reset to defaultValues (which we set above)
            setIsOpen(false)
        },
        onError: (err: ApiError) => {
            handleError(err)
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ["tags"] })
        },
    })

    const onSubmit: SubmitHandler<TagUpdate> = (data) => {
        mutation.mutate(data)
    }

    return (
        <DialogRoot
            size={{ base: "xs", md: "md" }}
            placement="center"
            open={isOpen}
            onOpenChange={({ open }) => setIsOpen(open)}
        >
            <DialogTrigger asChild>
                <Button variant="ghost" size="sm">
                    <FaExchangeAlt fontSize="16px" />
                    Edit Tag
                </Button>
            </DialogTrigger>

            <DialogContent>
                <form onSubmit={handleSubmit(onSubmit)}>
                    <DialogHeader>
                        <DialogTitle>Edit Tag</DialogTitle>
                    </DialogHeader>

                    <DialogBody>
                        <Text mb={4}>Update the tag name below.</Text>
                        <VStack gap={4}>
                            <Field
                                required
                                invalid={!!errors.name}
                                errorText={errors.name?.message}
                                label="Tag Name"
                            >
                                <Input
                                    id="name"
                                    placeholder="Name"
                                    type="text"
                                    {...register("name", {
                                        required: "Tag name is required",
                                        minLength: {
                                            value: 1,
                                            message: "Tag name cannot be empty",
                                        },
                                    })}
                                />
                            </Field>
                        </VStack>
                    </DialogBody>

                    <DialogFooter gap={2}>
                        <DialogActionTrigger asChild>
                            <Button
                                variant="subtle"
                                colorScheme="gray"
                                disabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                        </DialogActionTrigger>
                        <Button
                            variant="solid"
                            type="submit"
                            loading={isSubmitting}
                        >
                            Save Tag
                        </Button>
                    </DialogFooter>

                    <DialogCloseTrigger />
                </form>
            </DialogContent>
        </DialogRoot>
    )
}

export default EditTag
